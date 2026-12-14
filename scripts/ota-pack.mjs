#!/usr/bin/env node
/**
 * Pack & sign a VanBlog OTA hot-update bundle (.tar.gz + Ed25519-signed ota-manifest.json).
 *
 * Usage:
 *   OTA_SIGNING_PRIVATE_KEY="..." node scripts/ota-pack.mjs \
 *     --version v2.5.0 \
 *     --min-base v2.5.0 \
 *     --abi 1 \
 *     --out dist-ota \
 *     --notes-file CHANGE.md
 */
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { computeOtaDepsHash } = require('./ota-deps-hash.js');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      args[k.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
    }
  }
  return args;
}

function stableSortValue(value) {
  if (Array.isArray(value)) return value.map(stableSortValue);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) out[key] = stableSortValue(value[key]);
    }
    return out;
  }
  return value;
}

function copyFiltered(src, dst, skipNames = new Set(['node_modules', '.git', '.DS_Store'])) {
  if (!fs.existsSync(src)) return;
  const stat = fs.lstatSync(src);
  if (stat.isSymbolicLink()) return;
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (skipNames.has(entry)) continue;
      copyFiltered(path.join(src, entry), path.join(dst, entry), skipNames);
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

function main() {
  const args = parseArgs(process.argv);
  const rootDir = process.cwd();
  const pkgJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const rawVer = args.version || process.env.VAN_BLOG_VERSION || `v${pkgJson.version}`;
  const version = rawVer.startsWith('v') ? rawVer : `v${rawVer}`;
  const minBaseImageVersion = args['min-base'] || process.env.VAN_BLOG_OTA_MIN_BASE || 'v2.5.0';
  const abiVersion = Number(args.abi || process.env.VAN_BLOG_OTA_ABI || 1);
  const outDir = path.resolve(rootDir, args.out || 'dist-ota');
  const repo = args.repo || 'Mereithhh/vanblog';
  const cnMirrorBase = (args['cn-mirror-base'] || process.env.OTA_CN_MIRROR_BASE_URL || 'https://vanblog.mereith.com/ota').replace(/\/+$/, '');

  const privateKeyPem = (process.env.OTA_SIGNING_PRIVATE_KEY || '').trim().replace(/\\n/g, '\n');
  if (!privateKeyPem) {
    console.error('ERROR: OTA_SIGNING_PRIVATE_KEY env var is required to sign ota-manifest.json');
    process.exit(1);
  }

  let notes = '';
  if (args['notes-file'] && fs.existsSync(args['notes-file'])) {
    notes = fs.readFileSync(args['notes-file'], 'utf8').trim();
  }

  const adminDist = path.join(rootDir, 'packages', 'admin', 'dist');
  const serverDist = path.join(rootDir, 'packages', 'server', 'dist');
  const websiteStandalone = path.join(rootDir, 'packages', 'website', '.next', 'standalone');
  const websiteStatic = path.join(rootDir, 'packages', 'website', '.next', 'static');
  const websitePublic = path.join(rootDir, 'packages', 'website', 'public');
  const websiteConfig = path.join(rootDir, 'packages', 'website', 'next.config.js');
  const websitePkg = path.join(rootDir, 'packages', 'website', 'package.json');

  for (const required of [
    path.join(adminDist, 'index.html'),
    path.join(serverDist, 'main.js'),
    path.join(websiteStandalone, 'packages', 'website', 'server.js'),
  ]) {
    if (!fs.existsSync(required)) {
      console.error(`ERROR: Missing build artifact: ${required}`);
      process.exit(1);
    }
  }

  fs.mkdirSync(outDir, { recursive: true });
  const stageDir = path.join(outDir, `.stage-${version}-${Date.now()}`);
  fs.mkdirSync(stageDir, { recursive: true });

  try {
    // 1. Admin SPA static bundle
    copyFiltered(adminDist, path.join(stageDir, 'admin'));

    // 2. Compiled NestJS Server (JS only, base image provides node_modules)
    copyFiltered(serverDist, path.join(stageDir, 'server'));
    const serverPkg = path.join(rootDir, 'packages', 'server', 'package.json');
    if (fs.existsSync(serverPkg)) {
      fs.copyFileSync(serverPkg, path.join(stageDir, 'server', 'package.json'));
    }

    // 3. Next.js standalone website (JS + static + public, excluding node_modules)
    copyFiltered(websiteStandalone, path.join(stageDir, 'website'));
    copyFiltered(websiteStatic, path.join(stageDir, 'website', 'packages', 'website', '.next', 'static'));
    copyFiltered(websitePublic, path.join(stageDir, 'website', 'packages', 'website', 'public'));
    if (fs.existsSync(websiteConfig)) {
      fs.copyFileSync(websiteConfig, path.join(stageDir, 'website', 'packages', 'website', 'next.config.js'));
    }
    if (fs.existsSync(websitePkg)) {
      fs.copyFileSync(websitePkg, path.join(stageDir, 'website', 'packages', 'website', 'package.json'));
    }

    // Remove .tsbuildinfo if any
    for (const f of fs.readdirSync(path.join(stageDir, 'server'))) {
      if (f.endsWith('.tsbuildinfo')) {
        fs.unlinkSync(path.join(stageDir, 'server', f));
      }
    }

    const filename = `vanblog-ota-${version}.tar.gz`;
    const tarPath = path.join(outDir, filename);
    execFileSync('tar', ['-czf', tarPath, '-C', stageDir, 'admin', 'server', 'website']);

    const tarBuf = fs.readFileSync(tarPath);
    const sha256 = crypto.createHash('sha256').update(tarBuf).digest('hex');
    const size = tarBuf.byteLength;

    const ghReleaseUrl = `https://github.com/${repo}/releases/download/${version}/${filename}`;
    const urls = [
      { region: 'cn', label: 'VanBlog 官网国内镜像', url: `${cnMirrorBase}/${filename}` },
      { region: 'cn', label: 'GHFast 国内加速', url: `https://ghfast.top/${ghReleaseUrl}` },
      { region: 'cn', label: 'GHProxy 国内加速', url: `https://gh-proxy.com/${ghReleaseUrl}` },
      { region: 'global', label: 'GitHub Releases (Global)', url: ghReleaseUrl },
    ];

    const depsHash = computeOtaDepsHash(rootDir);
    const payload = {
      schemaVersion: 1,
      version,
      publishedAt: new Date().toISOString(),
      minBaseImageVersion,
      abiVersion,
      depsHash,
      notes,
      bundle: {
        filename,
        size,
        sha256,
        urls,
      },
    };

    const canonical = JSON.stringify(stableSortValue(payload));
    const signature = crypto
      .sign(null, Buffer.from(canonical, 'utf8'), privateKeyPem)
      .toString('base64');

    const manifest = { ...payload, signature };
    const manifestPath = path.join(outDir, 'ota-manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    console.log(`OTA bundle packed: ${tarPath} (${(size / 1024 / 1024).toFixed(2)} MiB)`);
    console.log(`SHA256: ${sha256}`);
    console.log(`Signed manifest: ${manifestPath}`);
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
}

main();
