import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createOtaSupervisor } = require('../ota-supervisor.js');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

function writeMockServer(dir, port, label, crashImmediately = false) {
  fs.mkdirSync(path.join(dir, 'server'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'admin'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'admin', 'index.html'), `<html>${label}</html>`);
  const code = crashImmediately
    ? `console.error("simulated crash for ${label}"); process.exit(1);`
    : `
const http = require('node:http');
const sharedMod = require('fake-base-dep');
const srv = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ version: process.env.VAN_BLOG_VERSION, label: ${JSON.stringify(label)}, dep: sharedMod.ok }));
});
srv.listen(${port}, '127.0.0.1');
process.on('SIGTERM', () => { srv.close(() => process.exit(0)); });
`;
  fs.writeFileSync(path.join(dir, 'server', 'main.js'), code);
}

async function waitForHttp(url, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

test('OTA supervisor performs live hot-swap and auto-rolls back crashing release', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-sup-test-'));
  const baseAppDir = path.join(tmp, 'app');
  const otaDir = path.join(tmp, 'ota');
  const runtimeDir = path.join(tmp, 'runtime');
  const port = await getFreePort();
  const healthUrl = `http://127.0.0.1:${port}/api/public/meta`;

  writeMockServer(baseAppDir, port, 'base-v2.5.0', false);
  // Put shared module ONLY in base node_modules (zero symlinks in OTA release -> proves NODE_PATH NAS/SMB compatibility!)
  fs.mkdirSync(path.join(baseAppDir, 'server', 'node_modules', 'fake-base-dep'), { recursive: true });
  fs.writeFileSync(
    path.join(baseAppDir, 'server', 'node_modules', 'fake-base-dep', 'index.js'),
    'module.exports = { ok: true };',
  );
  writeMockServer(path.join(otaDir, 'releases', 'v2.5.1'), port, 'ota-v2.5.1', false);
  writeMockServer(path.join(otaDir, 'releases', 'v2.5.2'), port, 'broken-v2.5.2', true);

  // Plant orphaned temp & staging debris to verify boot self-cleaning
  fs.mkdirSync(path.join(otaDir, 'tmp'), { recursive: true });
  fs.writeFileSync(path.join(otaDir, 'tmp', 'aborted.part'), 'junk');
  fs.mkdirSync(path.join(otaDir, 'releases', 'v2.5.9.staging-12345'), { recursive: true });

  const supervisor = createOtaSupervisor({
    baseAppDir,
    otaDir,
    runtimeDir,
    baseVersion: 'v2.5.0',
    healthUrl,
    healthTimeoutMs: 3000,
    pollIntervalMs: 120,
    writeLogs: false,
    exitOnShutdown: false,
  });

  const handle = supervisor.start();
  try {
    // 0. Verify orphaned temp & staging debris were swept on boot
    assert.equal(fs.existsSync(path.join(otaDir, 'tmp', 'aborted.part')), false);
    assert.equal(fs.existsSync(path.join(otaDir, 'releases', 'v2.5.9.staging-12345')), false);

    // 1. Verify base boot
    const v0 = await waitForHttp(healthUrl);
    assert.equal(v0.label, 'base-v2.5.0');
    assert.equal(v0.version, 'v2.5.0');
    assert.equal(v0.dep, true);
    assert.equal(
      fs.readFileSync(path.join(runtimeDir, 'admin', 'index.html'), 'utf8'),
      '<html>base-v2.5.0</html>',
    );

    // 2. Trigger live hot-swap to v2.5.1
    fs.writeFileSync(
      path.join(otaDir, 'pending.json'),
      JSON.stringify({ targetVersion: 'v2.5.1', previousVersion: 'v2.5.0' }),
    );
    await handle.triggerSwitch();

    const v1 = await waitForHttp(healthUrl);
    assert.equal(v1.label, 'ota-v2.5.1');
    assert.equal(v1.version, 'v2.5.1');
    assert.equal(
      fs.readFileSync(path.join(runtimeDir, 'admin', 'index.html'), 'utf8'),
      '<html>ota-v2.5.1</html>',
    );
    const st1 = supervisor.readState();
    assert.equal(st1.activeVersion, 'v2.5.1');
    assert.equal(st1.activeSource, 'ota');

    // 3. Trigger hot-swap to crashing v2.5.2 -> verify AUTOMATIC ROLLBACK to v2.5.1!
    fs.writeFileSync(
      path.join(otaDir, 'pending.json'),
      JSON.stringify({ targetVersion: 'v2.5.2', previousVersion: 'v2.5.1' }),
    );
    await handle.triggerSwitch();

    const afterRollback = await waitForHttp(healthUrl);
    assert.equal(afterRollback.label, 'ota-v2.5.1');
    assert.equal(afterRollback.version, 'v2.5.1');
    assert.equal(
      fs.readFileSync(path.join(runtimeDir, 'admin', 'index.html'), 'utf8'),
      '<html>ota-v2.5.1</html>',
    );
    const st2 = supervisor.readState();
    assert.equal(st2.activeVersion, 'v2.5.1');
    assert.equal(st2.lastRolledBackFrom, 'v2.5.2');
    assert.ok(String(st2.lastError || '').includes('自动回滚'));

    // 4. Simulate upgrading Docker base image to v2.6.0 -> verify stale OTA releases auto-wiped!
    await handle.stop();
    writeMockServer(baseAppDir, port, 'base-v2.6.0', false);
    const sup2 = createOtaSupervisor({
      baseAppDir,
      otaDir,
      runtimeDir,
      baseVersion: 'v2.6.0',
      healthUrl,
      healthTimeoutMs: 3000,
      pollIntervalMs: 120,
      writeLogs: false,
      exitOnShutdown: false,
    });
    const h2 = sup2.start();
    try {
      const vBase = await waitForHttp(healthUrl);
      assert.equal(vBase.label, 'base-v2.6.0');
      assert.equal(vBase.version, 'v2.6.0');
      assert.equal(fs.existsSync(path.join(otaDir, 'releases', 'v2.5.1')), false);
      assert.equal(sup2.readState().activeSource, 'base');
    } finally {
      await h2.stop();
    }
  } finally {
    await handle.stop();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
