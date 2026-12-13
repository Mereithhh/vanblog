const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

describe('admin i18n module', () => {
  const srcPath = path.resolve(__dirname, '../../src/utils/i18n.js');
  const src = fs.readFileSync(srcPath, 'utf8');

  it('defines zh-CN default, en, and zh-TW dictionaries', () => {
    assert.ok(src.includes("'zh-CN'"));
    assert.ok(src.includes("'zh-TW'"));
    assert.ok(src.includes('ADMIN_LOCALE_KEY'));
    assert.ok(src.includes('Theme Marketplace'));
    assert.ok(src.includes('Plugin Marketplace'));
  });

  it('wires LocaleButton and ConfigProvider in app.jsx', () => {
    const appSrc = fs.readFileSync(path.resolve(__dirname, '../../src/app.jsx'), 'utf8');
    assert.ok(appSrc.includes('LocaleButton'));
    assert.ok(appSrc.includes('ConfigProvider'));
    assert.ok(appSrc.includes('rootContainer'));
  });
});
