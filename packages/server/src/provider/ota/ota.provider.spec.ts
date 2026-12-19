import * as crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  buildOrderedBundleMirrors,
  buildOrderedManifestMirrors,
  compareSemver,
  OtaManifest,
  OtaManifestPayload,
  signManifestPayload,
  verifyManifestSignature,
} from './ota.crypto';
import { OtaProvider, validateTarEntries } from './ota.provider';
import { config } from 'src/config';

describe('OTA Crypto & Hot-Update Provider', () => {
  const savedEnv = { ...process.env };
  const originalDemo = config.demo;

  afterEach(() => {
    process.env = { ...savedEnv };
    (config as any).demo = originalDemo;
  });

  function makeProvider(savedSettings: any = { region: 'auto' }) {
    let stored = savedSettings;
    const settingModel: any = {
      findOne: jest.fn(() => ({
        exec: async () => (stored ? { type: 'ota', value: stored } : null),
      })),
      updateOne: jest.fn(async (_q: any, u: any) => {
        stored = u.value;
      }),
      create: jest.fn(async (doc: any) => {
        stored = doc.value;
      }),
    };
    return new OtaProvider(settingModel);
  }

  it('signs and verifies Ed25519 manifest and rejects tampered manifests', () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const payload: OtaManifestPayload = {
      schemaVersion: 1,
      version: 'v2.5.1',
      publishedAt: '2026-12-15T00:00:00Z',
      minBaseImageVersion: 'v2.5.0',
      abiVersion: 1,
      notes: 'Bug fixes',
      bundle: {
        filename: 'vanblog-ota-v2.5.1.tar.gz',
        size: 1234,
        sha256: 'a'.repeat(64),
        urls: [{ region: 'global', label: 'GitHub', url: 'https://example.com/a.tar.gz' }],
      },
    };

    const sig = signManifestPayload(payload, privateKey);
    const manifest: OtaManifest = { ...payload, signature: sig };
    expect(verifyManifestSignature(manifest, publicKey)).toBe(true);

    // Tampering a single field invalidates signature
    const tampered: OtaManifest = {
      ...manifest,
      bundle: { ...manifest.bundle, sha256: 'b'.repeat(64) },
    };
    expect(verifyManifestSignature(tampered, publicKey)).toBe(false);
  });

  it('compares semver accurately and orders CN vs Global mirrors properly', () => {
    expect(compareSemver('v2.5.1', 'v2.5.0')).toBeGreaterThan(0);
    expect(compareSemver('2.5.0', 'v2.5.0')).toBe(0);
    expect(compareSemver('v2.4.9', 'v2.5.0')).toBeLessThan(0);
    expect(compareSemver('v2.5.0', 'v2.5.0-rc.1')).toBeGreaterThan(0);

    const cnMirrors = buildOrderedManifestMirrors('cn');
    expect(cnMirrors[0].region).toBe('cn');
    const globalMirrors = buildOrderedManifestMirrors('global');
    expect(globalMirrors[0].region).toBe('global');

    const custom = buildOrderedManifestMirrors('cn', 'https://intranet.local/manifest.json');
    expect(custom[0].region).toBe('custom');
  });

  it('blocks path traversal entries in tarballs', () => {
    expect(() => validateTarEntries(['admin/index.html', 'server/main.js'])).not.toThrow();
    expect(() => validateTarEntries(['../etc/passwd'])).toThrow(/越权/);
    expect(() => validateTarEntries(['/etc/shadow'])).toThrow(/绝对路径/);
    expect(() => validateTarEntries(['server/../../escape.js'])).toThrow(/越权/);
    expect(() => validateTarEntries(['server/../admin/index.html'])).toThrow(/越权/);
    expect(() => validateTarEntries(['C:\\temp\\file'])).toThrow(/绝对路径/);
  });

  it.each(['symlink', 'hardlink', 'fifo'])('rejects an OTA %s before installing', async (kind) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-ota-entry-'));
    try {
      const archive = path.join(tmp, 'bundle.tar.gz');
      const release = path.join(tmp, 'release');
      fs.mkdirSync(release);
      fs.writeFileSync(path.join(release, 'current'), 'installed');
      const file = path.join(tmp, 'file');
      const extra = path.join(tmp, 'extra');
      fs.writeFileSync(file, 'ok');
      if (kind === 'symlink') fs.symlinkSync('file', extra);
      if (kind === 'hardlink') fs.linkSync(file, extra);
      if (kind === 'fifo') execFileSync('mkfifo', [extra]);
      execFileSync('tar', ['-czf', archive, '-C', tmp, 'file', 'extra'], {
        env: { ...process.env, COPYFILE_DISABLE: '1' },
      });

      await expect(makeProvider()['safeExtractBundle'](archive, release)).rejects.toThrow(
        /非法条目类型/,
      );
      expect(fs.readFileSync(path.join(release, 'current'), 'utf8')).toBe('installed');
      expect(fs.readdirSync(tmp).some((name) => name.startsWith('release.staging-'))).toBe(false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('rejects incompatible base image / ABI / depsHash with Docker upgrade hint', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-ota-compat-'));
    try {
      const provider = makeProvider();
      process.env.VAN_BLOG_BASE_VERSION = 'v2.5.0';
      process.env.VAN_BLOG_BASE_APP_DIR = tmp;
      process.env.VAN_BLOG_RUNTIME_DIR = path.join(tmp, 'runtime');
      process.env.VAN_BLOG_OTA_DIR = path.join(tmp, 'ota');
      process.env.VAN_BLOG_DEPS_HASH = '1111222233334444';
      process.env.VAN_BLOG_OTA_SUPERVISOR_PID = String(process.pid);
      (config as any).demo = 'false';

      const abiMismatch: OtaManifest = {
        schemaVersion: 1,
        version: 'v2.6.0',
        publishedAt: '2026-12-15T00:00:00Z',
        minBaseImageVersion: 'v2.5.0',
        abiVersion: 2,
        notes: 'Major Node upgrade',
        bundle: { filename: 'x.tar.gz', size: 100, sha256: 'a'.repeat(64), urls: [] },
        signature: 'sig',
      };
      expect(provider.evaluateCompatibility(abiMismatch).canHotUpdate).toBe(false);
      expect(provider.evaluateCompatibility(abiMismatch).incompatibilityReason).toContain('ABI');

      const depsMismatch: OtaManifest = {
        ...abiMismatch,
        abiVersion: 1,
        depsHash: '9999888877776666',
      };
      const depsCompat = provider.evaluateCompatibility(depsMismatch);
      expect(depsCompat.canHotUpdate).toBe(false);
      expect(depsCompat.incompatibilityReason).toContain('depsHash');

      const depsMatch: OtaManifest = {
        ...depsMismatch,
        depsHash: '1111222233334444',
      };
      expect(provider.evaluateCompatibility(depsMatch).canHotUpdate).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('falls back across broken/tampered mirror to valid mirror, verifies Ed25519 + SHA256, extracts and writes pending.json', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vanblog-ota-test-'));
    const baseAppDir = path.join(tmpRoot, 'app');
    const otaDir = path.join(tmpRoot, 'ota');
    const stageBundle = path.join(tmpRoot, 'stage');
    const tarFile = path.join(tmpRoot, 'vanblog-ota-v2.5.1.tar.gz');

    // Create fake base node_modules
    fs.mkdirSync(path.join(baseAppDir, 'server', 'node_modules'), { recursive: true });
    fs.mkdirSync(path.join(baseAppDir, 'website', 'node_modules'), { recursive: true });

    // Create valid OTA bundle structure
    fs.mkdirSync(path.join(stageBundle, 'admin'), { recursive: true });
    fs.mkdirSync(path.join(stageBundle, 'server'), { recursive: true });
    fs.mkdirSync(path.join(stageBundle, 'website', 'packages', 'website'), { recursive: true });
    fs.writeFileSync(path.join(stageBundle, 'admin', 'index.html'), '<html>v2.5.1</html>');
    fs.writeFileSync(path.join(stageBundle, 'server', 'main.js'), 'console.log("v2.5.1");');
    fs.writeFileSync(
      path.join(stageBundle, 'website', 'packages', 'website', 'server.js'),
      'console.log("web");',
    );
    execFileSync('tar', ['-czf', tarFile, '-C', stageBundle, 'admin', 'server', 'website']);

    const tarBuf = fs.readFileSync(tarFile);
    const sha256 = crypto.createHash('sha256').update(tarBuf).digest('hex');

    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    // Spin up local HTTP server simulating:
    //   /bad-mirror.tar.gz -> returns corrupted bytes (fails SHA256 -> must fall back!)
    //   /good-mirror.tar.gz -> returns real signed bundle
    //   /manifest.json -> returns signed manifest with bad CN mirror first, good Global mirror second
    let manifestJson = '';
    const srv = http.createServer((req, res) => {
      if (req.url === '/manifest.json') {
        res.setHeader('Content-Type', 'application/json');
        res.end(manifestJson);
        return;
      }
      if (req.url === '/bad-mirror.tar.gz') {
        res.end(Buffer.from('corrupted-mirror-data'));
        return;
      }
      if (req.url === '/good-mirror.tar.gz') {
        res.setHeader('Content-Length', String(tarBuf.byteLength));
        res.end(tarBuf);
        return;
      }
      res.statusCode = 502;
      res.end('bad gateway');
    });

    await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', resolve));
    const port = (srv.address() as any).port;

    const payload: OtaManifestPayload = {
      schemaVersion: 1,
      version: 'v2.5.1',
      publishedAt: new Date().toISOString(),
      minBaseImageVersion: 'v2.5.0',
      abiVersion: 1,
      notes: 'Test OTA release',
      bundle: {
        filename: 'vanblog-ota-v2.5.1.tar.gz',
        size: tarBuf.byteLength,
        sha256,
        urls: [
          { region: 'cn', label: 'Broken CN Mirror', url: `http://127.0.0.1:${port}/bad-mirror.tar.gz` },
          { region: 'global', label: 'Healthy Fallback Mirror', url: `http://127.0.0.1:${port}/good-mirror.tar.gz` },
        ],
      },
    };
    const signedManifest: OtaManifest = {
      ...payload,
      signature: signManifestPayload(payload, privateKey),
    };
    manifestJson = JSON.stringify(signedManifest);

    try {
      process.env.VAN_BLOG_OTA_PUBLIC_KEY = publicKey;
      process.env.VAN_BLOG_OTA_DIR = otaDir;
      process.env.VAN_BLOG_BASE_APP_DIR = baseAppDir;
      process.env.VAN_BLOG_VERSION = 'v2.5.0';
      process.env.VAN_BLOG_BASE_VERSION = 'v2.5.0';
      process.env.VAN_BLOG_OTA_SUPERVISOR_PID = String(process.pid);
      (config as any).demo = 'false';

      const provider = makeProvider({
        region: 'cn',
        customManifestUrl: `http://127.0.0.1:${port}/manifest.json`,
        customMirrorBase: '',
      });
      const signalSpy = jest.spyOn(provider as any, 'signalSupervisor').mockImplementation(() => {});

      const check = await provider.checkForUpdate();
      expect(check.hasUpdate).toBe(true);
      expect(check.canHotUpdate).toBe(true);
      expect(check.latestVersion).toBe('v2.5.1');

      const ordered = buildOrderedBundleMirrors(signedManifest, 'cn');
      expect(ordered[0].label).toBe('Broken CN Mirror');
      expect(ordered[1].label).toBe('Healthy Fallback Mirror');

      await expect(provider.applyUpdate({ expectedVersion: 'v2.5.2' })).rejects.toThrow('重新检查更新');
      await expect(provider.applyUpdate({ expectedSha256: '0'.repeat(64) })).rejects.toThrow('重新检查更新');
      expect(signalSpy).not.toHaveBeenCalled();
      const applied = await provider.applyUpdate({
        region: 'cn',
        expectedVersion: check.latestVersion,
        expectedSha256: check.manifest.bundle.sha256,
      });
      expect(applied.status).toBe('restarting');
      expect(applied.targetVersion).toBe('v2.5.1');
      expect(applied.mirrorUsed).toBe('Healthy Fallback Mirror');
      expect(signalSpy).toHaveBeenCalledTimes(1);

      // Verify extracted release + node_modules symlink + pending.json
      const relDir = path.join(otaDir, 'releases', 'v2.5.1');
      expect(fs.readFileSync(path.join(relDir, 'admin', 'index.html'), 'utf8')).toContain('v2.5.1');
      expect(fs.lstatSync(path.join(relDir, 'server', 'node_modules')).isSymbolicLink()).toBe(true);
      const pending = JSON.parse(fs.readFileSync(path.join(otaDir, 'pending.json'), 'utf8'));
      expect(pending.targetVersion).toBe('v2.5.1');
      expect(pending.previousVersion).toBe('v2.5.0');
    } finally {
      await new Promise<void>((resolve) => srv.close(() => resolve()));
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
