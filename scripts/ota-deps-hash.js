#!/usr/bin/env node
/**
 * Computes a deterministic short SHA256 fingerprint of runtime npm dependencies
 * in packages/server and packages/website.
 *
 * If any runtime dependency changes between releases, the fingerprint changes
 * and VanBlog OTA automatically requires a base Docker image upgrade instead
 * of hot-updating incompatible JS against stale base node_modules.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

function readSortedDeps(pkgPath) {
  if (!fs.existsSync(pkgPath)) return {};
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const deps = pkg.dependencies || {};
  const sorted = {};
  for (const k of Object.keys(deps).sort()) {
    sorted[k] = deps[k];
  }
  return sorted;
}

function computeOtaDepsHash(rootDir = process.cwd()) {
  const payload = {
    server: readSortedDeps(path.join(rootDir, 'packages', 'server', 'package.json')),
    website: readSortedDeps(path.join(rootDir, 'packages', 'website', 'package.json')),
  };
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 16);
}

if (require.main === module) {
  const rootArg = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  process.stdout.write(computeOtaDepsHash(rootArg) + '\n');
}

module.exports = { computeOtaDepsHash };
