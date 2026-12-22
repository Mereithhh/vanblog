#!/usr/bin/env node
/**
 * Validates a VanBlog Theme Engine v2 package (.vbtheme.json) before importing.
 * Usage: node skills/vanblog-theme-dev/scripts/validate-theme.mjs path/to/theme.vbtheme.json
 */
import fs from 'node:fs';

const VALID_SHELLS = new Set(['classic', 'studio', 'fluid', 'next-rail', 'cactus', 'bento', 'academic', 'motion', 'gallery']);
const VALID_HEADERS = new Set([
  'classic', 'studio', 'folio', 'line', 'tide', 'poster', 'workshop',
  'sidebar', 'glass', 'terminal', 'glacier', 'academic',
  'harbor', 'arc', 'vinyl', 'orbit', 'metro', 'letters', 'gallery',
]);
const filePath = process.argv[2];

if (!filePath) {
  console.error('Usage: node validate-theme.mjs <path-to-theme.vbtheme.json>');
  process.exit(1);
}

let pkg;
try {
  pkg = JSON.parse(fs.readFileSync(filePath, 'utf8'));
} catch (err) {
  console.error(`Invalid JSON in ${filePath}: ${err.message}`);
  process.exit(1);
}

const errors = [];
const warnings = [];

if (!pkg.themeId || !/^[a-z0-9-_]+$/.test(String(pkg.themeId))) {
  errors.push('themeId must match /^[a-z0-9-_]+$/');
}
if (!pkg.name || String(pkg.name).trim().length < 2) {
  errors.push('name is required (at least 2 chars)');
}
const shell = pkg.manifest?.layout?.shell;
if (!shell || !VALID_SHELLS.has(shell)) {
  errors.push(`manifest.layout.shell must be one of: ${Array.from(VALID_SHELLS).join(', ')}`);
}
const header = pkg.manifest?.layout?.header;
if (header !== undefined && !VALID_HEADERS.has(header)) {
  errors.push(`manifest.layout.header must be one of: ${Array.from(VALID_HEADERS).join(', ')}`);
}
if (!pkg.manifest?.i18n?.en?.name) {
  warnings.push('manifest.i18n.en.name missing (recommended for global i18n)');
}
if (!pkg.manifest?.i18n?.['zh-CN']?.name) {
  warnings.push('manifest.i18n["zh-CN"].name missing');
}
const css = String(pkg.customCss || '');
if (/<script/i.test(css)) {
  errors.push('customCss must not contain <script> tags');
}
if (css && !css.includes('dark')) {
  warnings.push('customCss does not mention .dark — check Dark Mode contrast manually');
}

if (warnings.length) {
  console.warn('Warnings:');
  for (const w of warnings) console.warn(`  - ${w}`);
}
if (errors.length) {
  console.error('Validation FAILED:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`PASS: ${pkg.themeId} (${pkg.name}) · shell=${shell}`);
