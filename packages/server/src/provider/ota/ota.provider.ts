import { isDemoSite } from 'src/utils/demo';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import compressing from 'compressing';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { SettingDocument } from 'src/scheme/setting.schema';
import { version as currentRuntimeVersion } from 'src/utils/loadConfig';
import {
  buildOrderedBundleMirrors,
  buildOrderedManifestMirrors,
  compareSemver,
  CURRENT_OTA_ABI_VERSION,
  getTrustedOtaPublicKey,
  OtaBundleMirror,
  OtaManifest,
  OtaRegionMode,
  sha256File,
  verifyManifestSignature,
} from './ota.crypto';

export interface OtaSettings {
  region: OtaRegionMode;
  customManifestUrl: string;
  customMirrorBase: string;
}

export interface OtaProgressState {
  phase:
    | 'idle'
    | 'checking'
    | 'downloading'
    | 'verifying'
    | 'extracting'
    | 'switching'
    | 'restarting'
    | 'error';
  targetVersion?: string;
  activeMirror?: string;
  percent?: number;
  bytesDownloaded?: number;
  totalBytes?: number;
  message?: string;
  updatedAt: number;
}

export interface OtaSupervisorState {
  activeVersion?: string;
  previousVersion?: string;
  activeSource?: 'base' | 'ota';
  baseImageVersion?: string;
  lastError?: string;
  lastRolledBackFrom?: string;
  updatedAt?: string;
}

export interface OtaCheckResult {
  checkedAt: string;
  currentVersion: string;
  baseImageVersion: string;
  otaAbi: number;
  latestVersion: string;
  hasUpdate: boolean;
  canHotUpdate: boolean;
  incompatibilityReason?: string;
  mirrorUsed: string;
  mirrorRegion: 'cn' | 'global' | 'custom';
  latencyMs: number;
  manifest: OtaManifest;
  dockerUpgradeHint: string;
}

const DEFAULT_OTA_SETTINGS: OtaSettings = {
  region: 'auto',
  customManifestUrl: '',
  customMirrorBase: '',
};

const MAX_BUNDLE_BYTES = 120 * 1024 * 1024; // 120 MiB hard cap
const MIN_FREE_DISK_BYTES = 80 * 1024 * 1024; // 80 MiB minimum headroom for SD cards / NAS
const DOWNLOAD_STALL_TIMEOUT_MS = 30_000; // Abort & switch mirror if 30s with 0 bytes received
const DOWNLOAD_MAX_TOTAL_MS = 10 * 60 * 1000; // 10 min hard ceiling for slow edge links

function raceFirstSuccess<T>(promises: Promise<T>[]): Promise<T> {
  return new Promise((resolve, reject) => {
    let remaining = promises.length;
    if (remaining === 0) {
      reject(new Error('No promises to race'));
      return;
    }
    const errors: any[] = [];
    let settled = false;
    for (const p of promises) {
      p.then(
        (val) => {
          if (!settled) {
            settled = true;
            resolve(val);
          }
        },
        (err) => {
          errors.push(err);
          remaining -= 1;
          if (remaining === 0 && !settled) {
            settled = true;
            reject(errors[0] || new Error('All mirrors failed'));
          }
        },
      );
    }
  });
}

function sanitizeVersionDirName(ver: string): string {
  const cleaned = String(ver || '').trim();
  if (!/^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(cleaned)) {
    throw new BadRequestException(`非法版本号格式: ${cleaned}`);
  }
  return cleaned.startsWith('v') ? cleaned : `v${cleaned}`;
}

export function validateTarEntries(entries: string[]): void {
  for (const entry of entries) {
    if (path.win32.parse(entry).root) {
      throw new Error(`压缩包包含非法绝对路径: ${entry}`);
    }
    if (!entry || entry.includes('\0') || entry.includes('\\') || entry.split('/').includes('..')) {
      throw new Error(`压缩包包含非法越权路径: ${entry}`);
    }
  }
}

// Use the same tar parser for preflight and extraction. Never materialize links or special files.
async function readBundle(tarPath: string, destination?: string) {
  const tar = new compressing.tar.UncompressStream();
  tar.on('entry', (header, entry, next) => {
    try {
      if (header.type !== 'file' && header.type !== 'directory') {
        throw new Error(`压缩包包含非法条目类型: ${header.type}`);
      }
      validateTarEntries([header.name]);
      if (!destination || header.type === 'directory') {
        if (destination) fs.mkdirSync(path.join(destination, header.name), { recursive: true });
        entry.resume();
        next();
        return;
      }

      const file = path.join(destination, header.name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const output = fs.createWriteStream(file, { flags: 'wx', mode: header.mode & 0o755 });
      pipeline(entry, output).then(next, (err) => tar.destroy(err));
    } catch (err) {
      tar.destroy(err);
    }
  });
  await pipeline(fs.createReadStream(tarPath), createGunzip(), tar);
}

export interface ApplyUpdateOptions {
  force?: boolean;
  region?: OtaRegionMode;
  expectedVersion?: string;
  expectedSha256?: string;
}

@Injectable()
export class OtaProvider {
  private readonly logger = new Logger(OtaProvider.name);
  private progress: OtaProgressState = { phase: 'idle', updatedAt: Date.now() };
  private busy = false;
  private lastCheck: OtaCheckResult | null = null;

  constructor(@InjectModel('Setting') private readonly settingModel: Model<SettingDocument>) {}

  getOtaDir(): string {
    return (process.env.VAN_BLOG_OTA_DIR || '/app/data/ota').trim();
  }

  getBaseAppDir(): string {
    return (process.env.VAN_BLOG_BASE_APP_DIR || '/app').trim();
  }

  getRuntimeDir(): string {
    return (process.env.VAN_BLOG_RUNTIME_DIR || path.join(this.getBaseAppDir(), 'runtime')).trim();
  }

  getCurrentDepsHash(): string {
    const fromEnv = (process.env.VAN_BLOG_DEPS_HASH || '').trim();
    if (fromEnv) return fromEnv;
    try {
      const hashFile = path.join(this.getBaseAppDir(), 'ota-deps.hash');
      if (fs.existsSync(hashFile)) {
        return fs.readFileSync(hashFile, 'utf8').trim();
      }
    } catch {}
    return '';
  }

  isRuntimeWritable(): boolean {
    const dir = this.getRuntimeDir();
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, `.ota-write-probe-${process.pid}-${Date.now()}`);
      fs.writeFileSync(probe, 'ok');
      fs.unlinkSync(probe);
      return true;
    } catch {
      return false;
    }
  }

  getDataDirFreeBytes(): number | null {
    const otaDir = this.getOtaDir();
    const probeDir = fs.existsSync(otaDir) ? otaDir : path.dirname(otaDir);
    try {
      if (typeof fs.statfsSync === 'function' && fs.existsSync(probeDir)) {
        const stats = fs.statfsSync(probeDir);
        return Number(stats.bavail) * Number(stats.bsize);
      }
    } catch {}
    return null;
  }

  getSupervisorPid(): number | null {
    const raw = Number(process.env.VAN_BLOG_OTA_SUPERVISOR_PID || 0);
    return Number.isInteger(raw) && raw > 1 ? raw : null;
  }

  isOtaDisabled(): boolean {
    return process.env.VAN_BLOG_DISABLE_OTA === 'true';
  }

  isDemoMode(): boolean {
    return isDemoSite();
  }

  getCurrentVersion(): string {
    return process.env.VAN_BLOG_VERSION || currentRuntimeVersion || 'dev';
  }

  getBaseImageVersion(): string {
    return process.env.VAN_BLOG_BASE_VERSION || this.getCurrentVersion();
  }

  private readSupervisorState(): OtaSupervisorState {
    const stateFile = path.join(this.getOtaDir(), 'state.json');
    try {
      if (fs.existsSync(stateFile)) {
        return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      }
    } catch {
      // ignore corrupted state file
    }
    return {};
  }

  listInstalledReleases(): string[] {
    const relDir = path.join(this.getOtaDir(), 'releases');
    try {
      if (!fs.existsSync(relDir)) return [];
      return fs
        .readdirSync(relDir)
        .filter((name) => /^v\d+\.\d+\.\d+/.test(name) && !name.includes('.staging-'))
        .sort((a, b) => compareSemver(b, a));
    } catch {
      return [];
    }
  }

  async getSettings(): Promise<OtaSettings> {
    try {
      const doc = await this.settingModel.findOne({ type: 'ota' }).exec();
      const raw = (doc?.value as any) || {};
      const region: OtaRegionMode =
        raw.region === 'cn' || raw.region === 'global' || raw.region === 'auto'
          ? raw.region
          : 'auto';
      return {
        region,
        customManifestUrl: String(raw.customManifestUrl || '').trim(),
        customMirrorBase: String(raw.customMirrorBase || '').trim(),
      };
    } catch {
      return { ...DEFAULT_OTA_SETTINGS };
    }
  }

  async updateSettings(input: Partial<OtaSettings>): Promise<OtaSettings> {
    if (this.isDemoMode()) {
      throw new BadRequestException('演示站不能修改更新设置');
    }
    const prev = await this.getSettings();
    const region: OtaRegionMode =
      input.region === 'cn' || input.region === 'global' || input.region === 'auto'
        ? input.region
        : prev.region;
    const next: OtaSettings = {
      region,
      customManifestUrl:
        input.customManifestUrl !== undefined
          ? String(input.customManifestUrl || '').trim()
          : prev.customManifestUrl,
      customMirrorBase:
        input.customMirrorBase !== undefined
          ? String(input.customMirrorBase || '').trim()
          : prev.customMirrorBase,
    };
    const existing = await this.settingModel.findOne({ type: 'ota' }).exec();
    if (existing) {
      await this.settingModel.updateOne({ type: 'ota' }, { value: next });
    } else {
      await this.settingModel.create({ type: 'ota', value: next });
    }
    return next;
  }

  async getStatus() {
    const settings = await this.getSettings();
    const supervisorState = this.readSupervisorState();
    const supervisorPid = this.getSupervisorPid();
    const freeBytes = this.getDataDirFreeBytes();
    return {
      version: this.getCurrentVersion(),
      baseImageVersion: supervisorState.baseImageVersion || this.getBaseImageVersion(),
      otaAbi: CURRENT_OTA_ABI_VERSION,
      depsHash: this.getCurrentDepsHash() || null,
      otaEnabled: !this.isOtaDisabled(),
      isDemo: this.isDemoMode(),
      supervisorAvailable: Boolean(supervisorPid),
      runtimeWritable: this.isRuntimeWritable(),
      dataDirFreeMiB: freeBytes != null ? Math.round(freeBytes / 1024 / 1024) : null,
      activeSource: supervisorState.activeSource || 'base',
      previousVersion: supervisorState.previousVersion || null,
      lastError: supervisorState.lastError || null,
      lastRolledBackFrom: supervisorState.lastRolledBackFrom || null,
      installedReleases: this.listInstalledReleases(),
      progress: this.progress,
      settings,
      lastCheck: this.lastCheck,
    };
  }

  private setProgress(patch: Partial<OtaProgressState>) {
    this.progress = {
      ...this.progress,
      ...patch,
      updatedAt: Date.now(),
    };
  }

  private async fetchSignedManifestFromMirror(
    mirror: OtaBundleMirror,
    timeoutMs = 8000,
  ): Promise<{ manifest: OtaManifest; mirror: OtaBundleMirror; latencyMs: number }> {
    const started = Date.now();
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(mirror.url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': `VanBlog-OTA/${this.getCurrentVersion()}`,
        },
        redirect: 'follow',
        signal: ac.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const manifest = (await res.json()) as OtaManifest;
      if (!manifest || !manifest.version || !manifest.bundle?.sha256) {
        throw new Error('Manifest 结构不完整');
      }
      const valid = verifyManifestSignature(manifest, getTrustedOtaPublicKey());
      if (!valid) {
        throw new Error('Ed25519 签名校验失败，已拒绝不可信清单');
      }
      return { manifest, mirror, latencyMs: Date.now() - started };
    } finally {
      clearTimeout(timer);
    }
  }

  async fetchLatestSignedManifest(
    settingsOverride?: Partial<OtaSettings>,
  ): Promise<{ manifest: OtaManifest; mirror: OtaBundleMirror; latencyMs: number }> {
    const saved = await this.getSettings();
    const region = settingsOverride?.region || saved.region || 'auto';
    const customManifestUrl =
      settingsOverride?.customManifestUrl !== undefined
        ? settingsOverride.customManifestUrl
        : saved.customManifestUrl;

    const mirrors = buildOrderedManifestMirrors(region, customManifestUrl);

    // In 'auto' mode (without custom override), race CN primary + Global primary in parallel for fastest verified response
    if (region === 'auto' && !customManifestUrl) {
      const cnMirrors = mirrors.filter((m) => m.region === 'cn');
      const globalMirrors = mirrors.filter((m) => m.region === 'global');
      const raceTargets: OtaBundleMirror[] = [];
      if (cnMirrors[0]) raceTargets.push(cnMirrors[0]);
      if (globalMirrors[0]) raceTargets.push(globalMirrors[0]);
      if (cnMirrors[1]) raceTargets.push(cnMirrors[1]);

      if (raceTargets.length > 0) {
        try {
          return await raceFirstSuccess(
            raceTargets.map((m) => this.fetchSignedManifestFromMirror(m, 7000)),
          );
        } catch {
          // fall through to full sequential fallback for remaining mirrors
        }
      }
    }

    const errors: string[] = [];
    for (const mirror of mirrors) {
      try {
        return await this.fetchSignedManifestFromMirror(mirror, 9000);
      } catch (err: any) {
        errors.push(`${mirror.label}: ${err?.name === 'AbortError' ? '超时' : err?.message || err}`);
      }
    }
    throw new BadRequestException(`所有更新源均不可达或验签失败：${errors.join(' | ')}`);
  }

  evaluateCompatibility(manifest: OtaManifest): {
    canHotUpdate: boolean;
    incompatibilityReason?: string;
  } {
    if (this.isDemoMode()) {
      return { canHotUpdate: false, incompatibilityReason: '演示站不能安装更新' };
    }
    if (this.isOtaDisabled()) {
      return {
        canHotUpdate: false,
        incompatibilityReason: '已关闭后台安装（VAN_BLOG_DISABLE_OTA=true），请在部署平台更新镜像。',
      };
    }
    if (!this.getSupervisorPid()) {
      return {
        canHotUpdate: false,
        incompatibilityReason: '此安装方式无法自动重启博客，请更新 Docker 镜像。',
      };
    }
    if (!this.isRuntimeWritable()) {
      return {
        canHotUpdate: false,
        incompatibilityReason: `运行时目录 ${this.getRuntimeDir()} 不可写（如 --read-only 只读根文件系统），请挂载可写卷或使用镜像升级`,
      };
    }
    if (Number(manifest.abiVersion || 1) > CURRENT_OTA_ABI_VERSION) {
      return {
        canHotUpdate: false,
        incompatibilityReason: `新版本需要底包 ABI v${manifest.abiVersion}（当前底包 ABI v${CURRENT_OTA_ABI_VERSION}），请拉取最新 Docker 镜像升级`,
      };
    }
    const localDepsHash = this.getCurrentDepsHash();
    if (manifest.depsHash && localDepsHash && manifest.depsHash !== localDepsHash) {
      return {
        canHotUpdate: false,
        incompatibilityReason: `新版本包含新增或升级的底层 npm 依赖（depsHash ${localDepsHash} -> ${manifest.depsHash}），请拉取最新 Docker 镜像升级`,
      };
    }
    const baseVer = this.getBaseImageVersion();
    if (
      manifest.minBaseImageVersion &&
      baseVer !== 'dev' &&
      compareSemver(baseVer, manifest.minBaseImageVersion) < 0
    ) {
      return {
        canHotUpdate: false,
        incompatibilityReason: `新版本要求底层镜像 >= ${manifest.minBaseImageVersion}（当前镜像 ${baseVer}），请拉取新 Docker 镜像升级`,
      };
    }
    const freeBytes = this.getDataDirFreeBytes();
    const requiredBytes = Math.max(Number(manifest.bundle?.size || 0) * 4, MIN_FREE_DISK_BYTES);
    if (freeBytes != null && freeBytes < requiredBytes) {
      return {
        canHotUpdate: false,
        incompatibilityReason: `数据卷剩余空间不足（可用 ${Math.round(freeBytes / 1024 / 1024)} MiB，至少需 ${Math.ceil(requiredBytes / 1024 / 1024)} MiB），请先清理磁盘后再热更`,
      };
    }
    return { canHotUpdate: true };
  }

  async checkForUpdate(settingsOverride?: Partial<OtaSettings>): Promise<OtaCheckResult> {
    this.setProgress({ phase: 'checking', message: '正在检查有没有可用的更新…' });
    try {
      const { manifest, mirror, latencyMs } = await this.fetchLatestSignedManifest(settingsOverride);
      const currentVersion = this.getCurrentVersion();
      const baseImageVersion = this.getBaseImageVersion();
      const hasUpdate =
        currentVersion === 'dev' ? true : compareSemver(manifest.version, currentVersion) > 0;
      const compat = this.evaluateCompatibility(manifest);
      const cleanTag = manifest.version.startsWith('v') ? manifest.version : `v${manifest.version}`;
      const result: OtaCheckResult = {
        checkedAt: new Date().toISOString(),
        currentVersion,
        baseImageVersion,
        otaAbi: CURRENT_OTA_ABI_VERSION,
        latestVersion: manifest.version,
        hasUpdate,
        canHotUpdate: compat.canHotUpdate,
        incompatibilityReason: compat.incompatibilityReason,
        mirrorUsed: mirror.label,
        mirrorRegion: mirror.region,
        latencyMs,
        manifest,
        dockerUpgradeHint: `docker pull mereith/van-blog:${cleanTag} && docker compose up -d`,
      };
      this.lastCheck = result;
      this.setProgress({ phase: 'idle', message: `检查完成：最新 ${manifest.version}` });
      return result;
    } catch (err: any) {
      this.setProgress({ phase: 'error', message: err?.message || '检查更新失败' });
      throw err;
    }
  }

  private async downloadBundleWithFallback(
    mirrors: OtaBundleMirror[],
    destPath: string,
    expectedSha256: string,
    expectedSize?: number,
  ): Promise<{ mirror: OtaBundleMirror; bytes: number }> {
    const errors: string[] = [];

    for (const mirror of mirrors) {
      const tmpFile = `${destPath}.part`;
      try {
        this.setProgress({
          phase: 'downloading',
          activeMirror: mirror.label,
          percent: 0,
          bytesDownloaded: 0,
          totalBytes: expectedSize || 0,
          message: `正在从 ${mirror.label} 下载更新包…`,
        });

        const ac = new AbortController();
        let stalled = false;
        let stallTimer = setTimeout(() => {
          stalled = true;
          ac.abort();
        }, DOWNLOAD_STALL_TIMEOUT_MS);
        const totalTimer = setTimeout(() => ac.abort(), DOWNLOAD_MAX_TOTAL_MS);
        const resetStallTimer = () => {
          clearTimeout(stallTimer);
          stallTimer = setTimeout(() => {
            stalled = true;
            ac.abort();
          }, DOWNLOAD_STALL_TIMEOUT_MS);
        };
        try {
          const res = await fetch(mirror.url, {
            method: 'GET',
            headers: { 'User-Agent': `VanBlog-OTA/${this.getCurrentVersion()}` },
            redirect: 'follow',
            signal: ac.signal,
          });
          resetStallTimer();
          if (!res.ok || !res.body) {
            throw new Error(`HTTP ${res.status}`);
          }
          const totalBytes = Number(res.headers.get('content-length') || expectedSize || 0);
          if (totalBytes > MAX_BUNDLE_BYTES) {
            throw new Error(`更新包体积超出安全上限 (${totalBytes} bytes)`);
          }

          const outStream = fs.createWriteStream(tmpFile);
          const reader = res.body.getReader();
          let downloaded = 0;

          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              resetStallTimer();
              downloaded += value.byteLength;
              if (downloaded > MAX_BUNDLE_BYTES) {
                throw new Error('更新包下载体积超出安全上限');
              }
              outStream.write(Buffer.from(value));
              this.setProgress({
                phase: 'downloading',
                activeMirror: mirror.label,
                bytesDownloaded: downloaded,
                totalBytes,
                percent: totalBytes > 0 ? Math.min(99, Math.round((downloaded / totalBytes) * 100)) : 50,
              });
            }
          } finally {
            await new Promise<void>((resolve, reject) => {
              outStream.end((err?: Error | null) => (err ? reject(err) : resolve()));
            });
          }

          this.setProgress({
            phase: 'verifying',
            activeMirror: mirror.label,
            percent: 100,
            message: '正在校验 SHA256 完整性…',
          });
          const actualSha = await sha256File(tmpFile);
          if (actualSha.toLowerCase() !== expectedSha256.toLowerCase()) {
            throw new Error(`SHA256 不匹配 (got ${actualSha.slice(0, 12)})`);
          }

          fs.renameSync(tmpFile, destPath);
          return { mirror, bytes: downloaded };
        } catch (innerErr: any) {
          if (innerErr?.name === 'AbortError' && stalled) {
            throw new Error('下载停滞超时 (30s 无数据)');
          }
          throw innerErr;
        } finally {
          clearTimeout(stallTimer);
          clearTimeout(totalTimer);
        }
      } catch (err: any) {
        try {
          if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
        } catch {}
        const reason = err?.name === 'AbortError' ? '下载超时' : err?.message || String(err);
        this.logger.warn(`OTA mirror failed (${mirror.label}): ${reason}`);
        errors.push(`${mirror.label}: ${reason}`);
      }
    }

    throw new BadRequestException(`所有镜像源下载或校验均失败：${errors.join(' | ')}`);
  }

  private linkBaseNodeModules(releaseDir: string) {
    const baseApp = this.getBaseAppDir();
    const pairs: Array<[string, string]> = [
      [path.join(baseApp, 'server', 'node_modules'), path.join(releaseDir, 'server', 'node_modules')],
      [path.join(baseApp, 'website', 'node_modules'), path.join(releaseDir, 'website', 'node_modules')],
      [
        path.join(baseApp, 'website', 'packages', 'website', 'node_modules'),
        path.join(releaseDir, 'website', 'packages', 'website', 'node_modules'),
      ],
    ];
    for (const [src, dst] of pairs) {
      if (!fs.existsSync(src)) continue;
      const parent = path.dirname(dst);
      if (!fs.existsSync(parent)) continue;
      if (fs.existsSync(dst)) continue;
      try {
        fs.symlinkSync(src, dst, 'dir');
      } catch (err: any) {
        // SMB / CIFS / NTFS NAS mounts may disallow symlinks (EPERM/EOPNOTSUPP);
        // ota-supervisor injects NODE_PATH so module resolution still works cleanly!
        this.logger.warn(
          `Symlink skipped for ${dst} (${err?.code || err?.message}); falling back to NODE_PATH`,
        );
      }
    }
  }

  private async safeExtractBundle(tarPath: string, releaseDir: string) {
    await readBundle(tarPath);
    const stagingDir = fs.mkdtempSync(`${releaseDir}.staging-`);
    try {
      await readBundle(tarPath, stagingDir);

      // Verify mandatory entrypoints exist inside extracted bundle
      const requiredFiles = [
        path.join(stagingDir, 'server', 'main.js'),
        path.join(stagingDir, 'admin', 'index.html'),
        path.join(stagingDir, 'website', 'packages', 'website', 'server.js'),
      ];
      for (const reqFile of requiredFiles) {
        if (!fs.lstatSync(reqFile, { throwIfNoEntry: false })?.isFile()) {
          throw new Error(`更新包缺少关键文件: ${path.relative(stagingDir, reqFile)}`);
        }
      }

      this.linkBaseNodeModules(stagingDir);

      if (fs.existsSync(releaseDir)) {
        fs.rmSync(releaseDir, { recursive: true, force: true });
      }
      fs.renameSync(stagingDir, releaseDir);
    } catch (err) {
      try {
        fs.rmSync(stagingDir, { recursive: true, force: true });
      } catch {}
      throw err;
    }
  }

  private writePendingSwitch(payload: {
    targetVersion: string;
    previousVersion: string;
    isRollback?: boolean;
  }) {
    const otaDir = this.getOtaDir();
    fs.mkdirSync(otaDir, { recursive: true });
    const tmp = path.join(otaDir, `pending.json.tmp-${Date.now()}`);
    const dst = path.join(otaDir, 'pending.json');
    fs.writeFileSync(
      tmp,
      JSON.stringify({ ...payload, requestedAt: new Date().toISOString() }, null, 2),
      'utf8',
    );
    fs.renameSync(tmp, dst);
  }

  private signalSupervisor() {
    const pid = this.getSupervisorPid();
    if (!pid) return;
    const t = setTimeout(() => {
      try {
        process.kill(pid, 'SIGUSR2');
      } catch (err: any) {
        this.logger.error(`Failed to signal OTA supervisor PID ${pid}: ${err?.message || err}`);
      }
    }, 300);
    t.unref?.();
  }

  async applyUpdate(options?: ApplyUpdateOptions) {
    if (this.busy) {
      throw new BadRequestException('正在安装更新，请稍候');
    }
    this.busy = true;
    try {
      const settings = await this.getSettings();
      const check = await this.checkForUpdate({ ...settings, region: options?.region || settings.region });
      // A mirror can advance between the user's preview and the install request.
      if (
        (options?.expectedVersion && options.expectedVersion !== check.latestVersion) ||
        (options?.expectedSha256 && options.expectedSha256 !== check.manifest.bundle.sha256)
      ) {
        throw new BadRequestException('可用的更新已变化，请重新检查更新再安装。');
      }
      if (!check.hasUpdate && !options?.force) {
        return {
          status: 'up_to_date',
          version: check.currentVersion,
          message: `当前已是最新版本 ${check.currentVersion}`,
        };
      }

      if (!check.canHotUpdate) {
        throw new BadRequestException(check.incompatibilityReason || '此安装方式不支持在后台更新');
      }

      const targetVersion = sanitizeVersionDirName(check.manifest.version);
      const otaDir = this.getOtaDir();
      const releasesDir = path.join(otaDir, 'releases');
      const tmpDir = path.join(otaDir, 'tmp');
      fs.mkdirSync(releasesDir, { recursive: true });
      fs.mkdirSync(tmpDir, { recursive: true });

      const tarPath = path.join(tmpDir, `${targetVersion}.tar.gz`);
      const mirrors = buildOrderedBundleMirrors(
        check.manifest,
        options?.region || settings.region,
        check.mirrorRegion,
        settings.customMirrorBase,
      );
      if (mirrors.length === 0) {
        throw new BadRequestException('更新清单未包含可用下载地址');
      }

      const dl = await this.downloadBundleWithFallback(
        mirrors,
        tarPath,
        check.manifest.bundle.sha256,
        check.manifest.bundle.size,
      );

      this.setProgress({
        phase: 'extracting',
        targetVersion,
        activeMirror: dl.mirror.label,
        message: '正在安全解压并准备运行环境…',
      });
      const releaseDir = path.join(releasesDir, targetVersion);
      await this.safeExtractBundle(tarPath, releaseDir);
      try {
        fs.unlinkSync(tarPath);
      } catch {}

      this.setProgress({
        phase: 'switching',
        targetVersion,
        activeMirror: dl.mirror.label,
        message: '校验通过，正在原子切换版本并重启服务（异常将在 30 秒内自动回滚）…',
      });

      this.writePendingSwitch({
        targetVersion,
        previousVersion: this.getCurrentVersion(),
        isRollback: false,
      });

      this.setProgress({
        phase: 'restarting',
        targetVersion,
        activeMirror: dl.mirror.label,
        message: `正在切换到 ${targetVersion}…`,
      });
      this.signalSupervisor();

      return {
        status: 'restarting',
        targetVersion,
        previousVersion: this.getCurrentVersion(),
        mirrorUsed: dl.mirror.label,
        bytesDownloaded: dl.bytes,
      };
    } catch (err: any) {
      this.setProgress({ phase: 'error', message: err?.message || '更新失败' });
      throw err;
    } finally {
      this.busy = false;
    }
  }

  async rollback(target?: string) {
    if (this.isDemoMode()) {
      throw new BadRequestException('演示站禁止回滚操作');
    }
    if (this.isOtaDisabled()) {
      throw new BadRequestException('已关闭后台更新（VAN_BLOG_DISABLE_OTA=true）');
    }
    if (!this.getSupervisorPid()) {
      throw new BadRequestException('当前非容器守护模式，无法执行自动回滚');
    }

    const state = this.readSupervisorState();
    const desired = String(target || state.previousVersion || 'base').trim();
    if (desired !== 'base') {
      const safeVer = sanitizeVersionDirName(desired);
      const relDir = path.join(this.getOtaDir(), 'releases', safeVer);
      if (!fs.existsSync(path.join(relDir, 'server', 'main.js'))) {
        throw new BadRequestException(`目标回滚版本 ${safeVer} 不存在或已清理`);
      }
      this.writePendingSwitch({
        targetVersion: safeVer,
        previousVersion: this.getCurrentVersion(),
        isRollback: true,
      });
      this.signalSupervisor();
      return { status: 'restarting', targetVersion: safeVer };
    }

    this.writePendingSwitch({
      targetVersion: 'base',
      previousVersion: this.getCurrentVersion(),
      isRollback: true,
    });
    this.signalSupervisor();
    return { status: 'restarting', targetVersion: 'base' };
  }
}
