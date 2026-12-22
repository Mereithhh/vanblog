#!/usr/bin/env node
/**
 * Generates official static JSON registries for vanblog.mereith.com/marketplace/
 * directly from the compiled server Builtin Theme & Plugin catalogs so they stay 100% in sync.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { showcaseOrder } from './theme-order.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const { BUILTIN_THEMES, THEME_LAYOUT_BLUEPRINTS } = require(
  path.join(root, 'packages/server/dist/provider/theme/theme.provider.js'),
);
const { BUILTIN_PLUGINS } = require(
  path.join(root, 'packages/server/dist/provider/plugin/plugin.provider.js'),
);

const outDir = path.join(root, 'docs/public/marketplace');
fs.mkdirSync(outDir, { recursive: true });

const updatedAt = new Date().toISOString();
const { version } = require('../package.json');

const themesPayload = {
  schemaVersion: 1,
  maintainer: 'Mereith',
  homepage: 'https://vanblog.mereith.com/marketplace/themes',
  updatedAt,
  count: BUILTIN_THEMES.length,
  themes: showcaseOrder(BUILTIN_THEMES, t => t.themeId).map((t) => ({
    themeId: t.themeId,
    name: t.name,
    version: t.version,
    author: t.author,
    description: t.description,
    builtin: true,
    category: t.manifest?.category || 'classic',
    previewLight: `https://vanblog.mereith.com/assets/themes/${t.themeId}-light.webp?v=${version}`,
    previewDark: `https://vanblog.mereith.com/assets/themes/${t.themeId}-dark.webp?v=${version}`,
    shell: (t.manifest?.layout || THEME_LAYOUT_BLUEPRINTS[t.themeId] || { shell: 'classic' }).shell,
    manifest: {
      ...(t.manifest || {}),
      layout: t.manifest?.layout || THEME_LAYOUT_BLUEPRINTS[t.themeId] || { shell: 'classic' },
    },
    config: t.config,
    customCss: t.customCss,
    customHead: t.customHead,
    customScript: t.customScript,
  })),
};

const pluginsPayload = {
  schemaVersion: 1,
  maintainer: 'Mereith',
  homepage: 'https://vanblog.mereith.com/marketplace/plugins',
  updatedAt,
  count: BUILTIN_PLUGINS.length,
  plugins: BUILTIN_PLUGINS.map((p) => ({
    pluginId: p.pluginId,
    name: p.name,
    version: p.version,
    author: p.author,
    description: p.description,
    builtin: true,
    defaultEnabled: p.enabled,
    category: p.manifest?.category || 'ops',
    manifest: p.manifest,
    config: p.config,
    script: p.script,
  })),
};

fs.writeFileSync(path.join(outDir, 'themes.json'), JSON.stringify(themesPayload, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'plugins.json'), JSON.stringify(pluginsPayload, null, 2) + '\n');

console.log(
  `Synced marketplace registries: ${themesPayload.count} themes, ${pluginsPayload.count} plugins -> ${outDir}`,
);
