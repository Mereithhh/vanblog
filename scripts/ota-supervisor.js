const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

function parseSemver(raw) {
  const cleaned = String(raw || '').trim().replace(/^v/i, '');
  const m = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] || '',
  };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (!pa.prerelease && pb.prerelease) return 1;
  if (pa.prerelease && !pb.prerelease) return -1;
  return pa.prerelease.localeCompare(pb.prerelease);
}

function atomicSymlink(target, linkPath) {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  const tmpLink = `${linkPath}.tmp-${process.pid}-${Date.now()}`;
  try {
    if (fs.existsSync(tmpLink)) fs.unlinkSync(tmpLink);
  } catch {}
  fs.symlinkSync(target, tmpLink, 'dir');
  fs.renameSync(tmpLink, linkPath);
}

function probeHealth(url, timeoutMs = 2000) {
  return new Promise((resolve) => {
    try {
      const req = http.get(url, { timeout: timeoutMs }, (res) => {
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 400);
      });
      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

function createOtaSupervisor(options = {}) {
  const baseAppDir = options.baseAppDir || process.env.VAN_BLOG_BASE_APP_DIR || '/app';
  const otaDir = options.otaDir || process.env.VAN_BLOG_OTA_DIR || '/app/data/ota';
  const runtimeDir = options.runtimeDir || process.env.VAN_BLOG_RUNTIME_DIR || path.join(baseAppDir, 'runtime');
  const logDir = options.logDir || process.env.VAN_BLOG_LOG || '/var/log';
  const baseVersion = options.baseVersion || process.env.VAN_BLOG_BASE_VERSION || process.env.VAN_BLOG_VERSION || 'dev';
  const healthUrl = options.healthUrl || process.env.VAN_BLOG_OTA_HEALTH_URL || 'http://127.0.0.1:3000/api/public/meta';
  const healthTimeoutMs = Number(options.healthTimeoutMs || process.env.VAN_BLOG_OTA_HEALTH_TIMEOUT_MS || 30000);
  const pollIntervalMs = Number(options.pollIntervalMs || 500);
  const otaDisabled = options.otaDisabled ?? (process.env.VAN_BLOG_DISABLE_OTA === 'true');
  const nodeBin = options.nodeBin || process.execPath || 'node';
  const writeLogs = options.writeLogs !== false;

  let child = null;
  let switching = false;
  let shuttingDown = false;
  let pendingTimer = null;

  const stateFile = path.join(otaDir, 'state.json');
  const pendingFile = path.join(otaDir, 'pending.json');
  const currentLink = path.join(otaDir, 'current');
  const releasesDir = path.join(otaDir, 'releases');
  const runtimeAdminLink = path.join(runtimeDir, 'admin');

  function log(msg, isError = false) {
    const line = `[vanblog-supervisor] ${msg}\n`;
    if (isError) process.stderr.write(line);
    else process.stdout.write(line);
    if (writeLogs) {
      try {
        fs.mkdirSync(logDir, { recursive: true });
        fs.writeFileSync(path.join(logDir, 'vanblog-stdio.log'), line, { flag: 'a' });
        fs.writeFileSync(
          path.join(logDir, isError ? 'vanblog-stderr.log' : 'vanblog-stdout.log'),
          line,
          { flag: 'a' },
        );
      } catch {}
    }
  }

  function readState() {
    try {
      if (fs.existsSync(stateFile)) {
        return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      }
    } catch {}
    return {};
  }

  function writeState(next) {
    try {
      fs.mkdirSync(otaDir, { recursive: true });
      const tmp = `${stateFile}.tmp-${Date.now()}`;
      fs.writeFileSync(tmp, JSON.stringify({ ...next, updatedAt: new Date().toISOString() }, null, 2), 'utf8');
      fs.renameSync(tmp, stateFile);
    } catch (err) {
      log(`writeState failed: ${err.message}`, true);
    }
  }

  function isValidReleaseDir(dir) {
    return (
      fs.existsSync(path.join(dir, 'server', 'main.js')) &&
      fs.existsSync(path.join(dir, 'admin', 'index.html'))
    );
  }

  function resolveTarget(versionTag) {
    if (!otaDisabled && versionTag && versionTag !== 'base') {
      const relDir = path.join(releasesDir, versionTag);
      if (isValidReleaseDir(relDir)) {
        return {
          source: 'ota',
          version: versionTag,
          releaseDir: relDir,
          serverDir: path.join(relDir, 'server'),
          websiteDir: path.join(relDir, 'website'),
          adminDir: path.join(relDir, 'admin'),
        };
      }
    }
    return {
      source: 'base',
      version: baseVersion,
      releaseDir: null,
      serverDir: path.join(baseAppDir, 'server'),
      websiteDir: path.join(baseAppDir, 'website'),
      adminDir: path.join(baseAppDir, 'admin'),
    };
  }

  function applySymlinks(target) {
    if (target.source === 'ota' && target.releaseDir) {
      try {
        atomicSymlink(target.releaseDir, currentLink);
      } catch (err) {
        log(`failed to update current symlink: ${err.message}`, true);
      }
    } else {
      try {
        if (fs.existsSync(currentLink) || fs.lstatSync(currentLink).isSymbolicLink()) {
          fs.unlinkSync(currentLink);
        }
      } catch {}
    }
    if (fs.existsSync(target.adminDir)) {
      try {
        atomicSymlink(target.adminDir, runtimeAdminLink);
      } catch (err) {
        log(`failed to update runtime admin symlink: ${err.message}`, true);
      }
    }
  }

  function resolveInitialTarget() {
    if (otaDisabled) {
      return resolveTarget('base');
    }
    const state = readState();
    const candidateVer = state.activeSource === 'ota' ? state.activeVersion : null;
    if (candidateVer) {
      // If Docker base image was upgraded to >= OTA version, automatically prefer the fresh base image!
      if (baseVersion !== 'dev' && compareSemver(baseVersion, candidateVer) >= 0) {
        log(`Base Docker image (${baseVersion}) >= previous OTA (${candidateVer}); switching to base image.`);
        return resolveTarget('base');
      }
      const resolved = resolveTarget(candidateVer);
      if (resolved.source === 'ota') {
        return resolved;
      }
    }
    return resolveTarget('base');
  }

  function pruneOldReleases(keepSet) {
    try {
      if (!fs.existsSync(releasesDir)) return;
      const entries = fs
        .readdirSync(releasesDir)
        .filter((n) => /^v\d+\.\d+\.\d+/.test(n) && !n.includes('.staging-'))
        .sort((a, b) => compareSemver(b, a));
      const keep = new Set(keepSet.filter(Boolean));
      for (const name of entries.slice(0, 3)) keep.add(name);
      for (const name of entries) {
        if (!keep.has(name)) {
          fs.rmSync(path.join(releasesDir, name), { recursive: true, force: true });
          log(`Pruned old OTA release: ${name}`);
        }
      }
    } catch {}
  }

  function spawnChild(target) {
    const childEnv = {
      ...process.env,
      VAN_BLOG_VERSION: target.version,
      VAN_BLOG_BASE_VERSION: baseVersion,
      VAN_BLOG_WEBSITE_ROOT: target.websiteDir,
      VAN_BLOG_OTA_DIR: otaDir,
      VAN_BLOG_BASE_APP_DIR: baseAppDir,
      VAN_BLOG_OTA_SUPERVISOR_PID: String(process.pid),
    };
    const proc = spawn(nodeBin, ['main.js'], {
      cwd: target.serverDir,
      env: childEnv,
      detached: process.platform !== 'win32',
    });

    const pipeOut = (chunk, isErr) => {
      const str = chunk.toString();
      if (isErr) process.stderr.write(str);
      else process.stdout.write(str);
      if (writeLogs) {
        try {
          fs.mkdirSync(logDir, { recursive: true });
          fs.writeFileSync(
            path.join(logDir, isErr ? 'vanblog-stderr.log' : 'vanblog-stdout.log'),
            str,
            { flag: 'a' },
          );
          fs.writeFileSync(path.join(logDir, 'vanblog-stdio.log'), str, { flag: 'a' });
        } catch {}
      }
    };
    proc.stdout?.on('data', (d) => pipeOut(d, false));
    proc.stderr?.on('data', (d) => pipeOut(d, true));
    return proc;
  }

  function stopChild(proc, graceMs = 8000) {
    return new Promise((resolve) => {
      if (!proc || proc.exitCode !== null || proc.killed) {
        resolve();
        return;
      }
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(killTimer);
        resolve();
      };
      proc.once('exit', finish);
      const killTimer = setTimeout(() => {
        try {
          if (process.platform !== 'win32' && proc.pid) process.kill(-proc.pid, 'SIGKILL');
          else proc.kill('SIGKILL');
        } catch {}
        finish();
      }, graceMs);
      try {
        if (process.platform !== 'win32' && proc.pid) process.kill(-proc.pid, 'SIGTERM');
        else proc.kill('SIGTERM');
      } catch {
        finish();
      }
    });
  }

  async function waitForHealth(proc, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (proc.exitCode !== null) {
        return { healthy: false, reason: `进程提前退出 (code=${proc.exitCode})` };
      }
      const ok = await probeHealth(healthUrl, 1500);
      if (ok && proc.exitCode === null) {
        return { healthy: true };
      }
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }
    return { healthy: false, reason: `健康检查超时 (${Math.round(timeoutMs / 1000)}s)` };
  }

  let activeTarget = null;

  async function handlePendingSwitch() {
    if (switching || shuttingDown || otaDisabled) return;
    if (!fs.existsSync(pendingFile)) return;

    let pending;
    try {
      pending = JSON.parse(fs.readFileSync(pendingFile, 'utf8'));
    } catch {
      try {
        fs.unlinkSync(pendingFile);
      } catch {}
      return;
    }

    switching = true;
    const prevTarget = activeTarget || resolveTarget('base');
    const prevState = readState();
    const nextTarget = resolveTarget(pending.targetVersion);

    log(`Starting OTA switch: ${prevTarget.version} (${prevTarget.source}) -> ${nextTarget.version} (${nextTarget.source})`);

    try {
      await stopChild(child);
      child = null;

      applySymlinks(nextTarget);
      const candidateProc = spawnChild(nextTarget);
      child = candidateProc;

      const check = await waitForHealth(candidateProc, healthTimeoutMs);
      if (check.healthy) {
        activeTarget = nextTarget;
        try {
          if (fs.existsSync(pendingFile)) fs.unlinkSync(pendingFile);
        } catch {}
        writeState({
          activeVersion: nextTarget.version,
          previousVersion: prevTarget.source === 'ota' ? prevTarget.version : 'base',
          activeSource: nextTarget.source,
          baseImageVersion: baseVersion,
          lastError: null,
          lastRolledBackFrom: null,
        });
        pruneOldReleases([nextTarget.version, prevTarget.version]);
        log(`OTA switch succeeded! Active version: ${nextTarget.version} (${nextTarget.source})`);
      } else {
        log(`OTA health check FAILED for ${nextTarget.version}: ${check.reason}. Auto-rolling back to ${prevTarget.version}!`, true);
        await stopChild(candidateProc, 4000);
        child = null;

        applySymlinks(prevTarget);
        const rollbackProc = spawnChild(prevTarget);
        child = rollbackProc;
        activeTarget = prevTarget;

        try {
          if (fs.existsSync(pendingFile)) fs.unlinkSync(pendingFile);
        } catch {}
        writeState({
          ...prevState,
          activeVersion: prevTarget.version,
          activeSource: prevTarget.source,
          baseImageVersion: baseVersion,
          lastError: `升级 ${nextTarget.version} 失败并已自动回滚至 ${prevTarget.version}：${check.reason}`,
          lastRolledBackFrom: nextTarget.version,
        });
        await waitForHealth(rollbackProc, Math.min(healthTimeoutMs, 15000));
        log(`Auto-rollback restored ${prevTarget.version}`);
      }
    } finally {
      switching = false;
    }
  }

  function start() {
    activeTarget = resolveInitialTarget();
    applySymlinks(activeTarget);
    const prevState = readState();
    writeState({
      ...prevState,
      activeVersion: activeTarget.version,
      activeSource: activeTarget.source,
      baseImageVersion: baseVersion,
    });
    log(`Booting VanBlog ${activeTarget.version} (${activeTarget.source}) from ${activeTarget.serverDir}`);
    child = spawnChild(activeTarget);

    // Watch pending.json periodically as fallback in case SIGUSR2 is missed
    pendingTimer = setInterval(() => {
      if (!switching && !shuttingDown && fs.existsSync(pendingFile)) {
        handlePendingSwitch().catch((err) => log(`Switch error: ${err.message}`, true));
      }
    }, 1500);

    const onUsr2 = () => {
      handlePendingSwitch().catch((err) => log(`SIGUSR2 switch error: ${err.message}`, true));
    };
    const onShutdown = async (sig) => {
      if (shuttingDown) return;
      shuttingDown = true;
      if (pendingTimer) clearInterval(pendingTimer);
      log(`Received ${sig}, shutting down cleanly...`);
      await stopChild(child, 5000);
      if (options.exitOnShutdown !== false) {
        process.exit(0);
      }
    };

    process.on('SIGUSR2', onUsr2);
    process.on('SIGINT', () => onShutdown('SIGINT'));
    process.on('SIGTERM', () => onShutdown('SIGTERM'));

    return {
      triggerSwitch: () => handlePendingSwitch(),
      getActiveTarget: () => activeTarget,
      stop: async () => {
        shuttingDown = true;
        if (pendingTimer) clearInterval(pendingTimer);
        process.off('SIGUSR2', onUsr2);
        await stopChild(child, 4000);
        child = null;
      },
    };
  }

  return { start, resolveTarget, readState };
}

module.exports = {
  createOtaSupervisor,
  compareSemver,
  atomicSymlink,
  probeHealth,
};
