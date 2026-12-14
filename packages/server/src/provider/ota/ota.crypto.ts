import * as crypto from 'node:crypto';
import * as fs from 'node:fs';

export type OtaRegionMode = 'auto' | 'cn' | 'global';

export interface OtaBundleMirror {
  region: 'cn' | 'global' | 'custom';
  label: string;
  url: string;
}

export interface OtaManifestPayload {
  schemaVersion: number;
  version: string;
  publishedAt: string;
  minBaseImageVersion: string;
  abiVersion: number;
  depsHash?: string;
  notes: string;
  bundle: {
    filename: string;
    size: number;
    sha256: string;
    urls: OtaBundleMirror[];
  };
}

export interface OtaManifest extends OtaManifestPayload {
  signature: string;
}

/**
 * Official VanBlog Ed25519 public key for verifying OTA manifests.
 * Can be overridden by self-builders / forks via VAN_BLOG_OTA_PUBLIC_KEY.
 */
export const OFFICIAL_OTA_PUBLIC_KEY_PEM = [
  '-----BEGIN PUBLIC KEY-----',
  'MCowBQYDK2VwAyEAeaRGxMhT7EA1gXMgyw5jIXuRGKcf+Qy61I0T6QcIBXk=',
  '-----END PUBLIC KEY-----',
].join('\n');

export const CURRENT_OTA_ABI_VERSION = Number(process.env.VAN_BLOG_OTA_ABI || 1);

export function getTrustedOtaPublicKey(): string {
  const custom = (process.env.VAN_BLOG_OTA_PUBLIC_KEY || '').trim();
  if (custom) {
    return custom.replace(/\\n/g, '\n');
  }
  return OFFICIAL_OTA_PUBLIC_KEY_PEM;
}

function stableSortValue(value: any): any {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        out[key] = stableSortValue(value[key]);
      }
    }
    return out;
  }
  return value;
}

export function canonicalizeManifestPayload(manifest: OtaManifestPayload | OtaManifest): string {
  const { signature: _sig, ...rest } = manifest as OtaManifest;
  return JSON.stringify(stableSortValue(rest));
}

export function signManifestPayload(payload: OtaManifestPayload, privateKeyPem: string): string {
  const canonical = canonicalizeManifestPayload(payload);
  const sig = crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKeyPem);
  return sig.toString('base64');
}

export function verifyManifestSignature(
  manifest: OtaManifest,
  publicKeyPem = getTrustedOtaPublicKey(),
): boolean {
  if (!manifest || typeof manifest.signature !== 'string' || !manifest.signature.trim()) {
    return false;
  }
  try {
    const canonical = canonicalizeManifestPayload(manifest);
    const sigBuf = Buffer.from(manifest.signature.trim(), 'base64');
    return crypto.verify(null, Buffer.from(canonical, 'utf8'), publicKeyPem, sigBuf);
  } catch {
    return false;
  }
}

export async function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string;
}

export function parseSemver(raw?: string | null): ParsedSemver | null {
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

/**
 * Returns >0 if a > b, 0 if equal, <0 if a < b.
 */
export function compareSemver(a?: string | null, b?: string | null): number {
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

const DEFAULT_MANIFEST_MIRRORS: OtaBundleMirror[] = [
  {
    region: 'cn',
    label: 'VanBlog 官网国内镜像',
    url: 'https://vanblog.mereith.com/ota/manifest.json',
  },
  {
    region: 'cn',
    label: 'GHFast 国内加速',
    url: 'https://ghfast.top/https://github.com/Mereithhh/vanblog/releases/latest/download/ota-manifest.json',
  },
  {
    region: 'cn',
    label: 'GHProxy 国内加速',
    url: 'https://gh-proxy.com/https://github.com/Mereithhh/vanblog/releases/latest/download/ota-manifest.json',
  },
  {
    region: 'global',
    label: 'GitHub Releases (Global)',
    url: 'https://github.com/Mereithhh/vanblog/releases/latest/download/ota-manifest.json',
  },
];

export function buildOrderedManifestMirrors(
  region: OtaRegionMode = 'auto',
  customManifestUrl?: string,
): OtaBundleMirror[] {
  const envCustom = (process.env.VAN_BLOG_OTA_MANIFEST_URL || '').trim();
  const custom = (customManifestUrl || envCustom || '').trim();
  const list: OtaBundleMirror[] = [];
  if (custom) {
    list.push({ region: 'custom', label: '自定义源', url: custom });
  }
  const cnList = DEFAULT_MANIFEST_MIRRORS.filter((m) => m.region === 'cn');
  const globalList = DEFAULT_MANIFEST_MIRRORS.filter((m) => m.region === 'global');

  if (region === 'global') {
    list.push(...globalList, ...cnList);
  } else {
    // Both 'cn' and 'auto' order (auto also races global + cn in parallel)
    list.push(...cnList, ...globalList);
  }
  return list;
}

export function buildOrderedBundleMirrors(
  manifest: OtaManifest,
  region: OtaRegionMode = 'auto',
  preferredRegion?: 'cn' | 'global' | 'custom',
  customMirrorBase?: string,
): OtaBundleMirror[] {
  const urls = Array.isArray(manifest?.bundle?.urls) ? manifest.bundle.urls : [];
  const list: OtaBundleMirror[] = [];
  const cleanCustomBase = (customMirrorBase || process.env.VAN_BLOG_OTA_MIRROR_BASE || '')
    .trim()
    .replace(/\/+$/, '');

  if (cleanCustomBase && manifest?.bundle?.filename) {
    list.push({
      region: 'custom',
      label: '自定义镜像源',
      url: `${cleanCustomBase}/${manifest.bundle.filename}`,
    });
  }

  const effectivePref =
    region === 'cn'
      ? 'cn'
      : region === 'global'
        ? 'global'
        : preferredRegion === 'cn' || preferredRegion === 'global'
          ? preferredRegion
          : 'cn';

  const primary = urls.filter((u) => u.region === effectivePref);
  const secondary = urls.filter((u) => u.region !== effectivePref);
  list.push(...primary, ...secondary);

  // Deduplicate by URL
  const seen = new Set<string>();
  return list.filter((item) => {
    if (!item?.url || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}
