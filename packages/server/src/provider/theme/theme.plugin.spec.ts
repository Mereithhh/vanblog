import { createSqliteConnection } from 'src/database/sqlite/client';
import { SQLITE_TABLE_MAPPINGS } from 'src/database/sqlite/mappings';
import { createSqliteModel } from 'src/database/sqlite/model-adapter';
import { CODE_THEME_PALETTES, THEME_SEEDS, ThemeProvider, compileCodeThemeCss } from './theme.provider';
import { PluginProvider } from '../plugin/plugin.provider';
import { RevisionProvider } from '../revision/revision.provider';

describe('Theme, Plugin, and Revision Systems on SQLite', () => {
  it('seeds builtin themes, activates custom theme, and compiles CSS', async () => {
    const conn = createSqliteConnection(':memory:');
    const ThemeModel = createSqliteModel(
      conn.db,
      SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Theme')!,
    );
    const isrCalls: string[] = [];
    const themeProvider = new ThemeProvider(ThemeModel, {
      activeAll: (reason: string) => isrCalls.push(reason),
    } as any);

    const themes = await themeProvider.listThemes();
    expect(themes).toHaveLength(15);
    expect(themes.filter(theme => theme.manifest?.layout?.shell === 'motion')).toHaveLength(6);
    expect(themes.some(theme => ['default', 'nordic-calm', 'midnight-ocean', 'fluid-glass'].includes(theme.themeId))).toBe(false);
    expect((await themeProvider.getActiveTheme()).themeId).toBe('vanblog-v2');
    for (const theme of themes) {
      expect(theme.author).toBe('Mereith');
      expect(theme.manifest?.i18n?.['zh-CN']?.name).toBeTruthy();
      expect(theme.manifest?.i18n?.en?.name).toBeTruthy();
      expect(theme.manifest?.i18n?.['zh-TW']?.name).toBeTruthy();
    }
    await themeProvider.activateTheme('swiss-brutalist');
    const swissPayload = await themeProvider.getPublicActiveThemePayload();
    expect(swissPayload.compiledCss).toContain('#e11d48');

    await themeProvider.createCustomTheme({
      themeId: 'my-theme',
      name: 'My Theme',
      customCss: '.custom-marker { color: red; }',
    });
    await themeProvider.activateTheme('my-theme');
    const payload = await themeProvider.getPublicActiveThemePayload();
    expect(payload.themeId).toBe('my-theme');
    expect(payload.compiledCss).toContain('.custom-marker');
    expect(isrCalls.length).toBeGreaterThan(0);
    conn.sqlite.close();
  });

  it('compiles self-contained, WCAG-AA code block themes without painting code.hljs separately from pre', () => {
    const relativeLuminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string) => {
      const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };

    expect(compileCodeThemeCss('default')).toBe('');
    expect(compileCodeThemeCss('github')).toBe('');

    for (const [name, palette] of Object.entries(CODE_THEME_PALETTES)) {
      const css = compileCodeThemeCss(name);
      expect(css).toContain(`.markdown-body pre:has(> .code-block-wrapper)`);
      expect(css).toContain(`background-color: ${palette.bg} !important`);
      expect(css).toContain(`.markdown-body pre code.hljs { background: transparent !important;`);
      expect(css).toContain(`.code-line-number { color: ${palette.lineNumber} !important;`);
      expect(css).toContain(`.hljs-keyword`);
      expect(css).toContain(`.hljs-string`);
      expect(css).toContain(`.hljs-comment`);
      expect(css).not.toMatch(/pre\s+code\.hljs\s*\{\s*background:\s*#/);

      const fgKeys = [
        'fg',
        'header',
        'lineNumber',
        'comment',
        'meta',
        'keyword',
        'builtin',
        'string',
        'number',
        'title',
        'attr',
        'tag',
        'bullet',
      ] as const;
      for (const key of fgKeys) {
        expect(contrast(palette[key], palette.bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('updates the shipped CSS once without replacing local styles or switching themes', async () => {
    const conn = createSqliteConnection(':memory:');
    const model = createSqliteModel(conn.db, SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Theme')!);
    const themes = new ThemeProvider(model, { activeAll: () => {} } as any);
    try {
      await themes.activateTheme('minimal-mono');
      const original = String.raw`body:not(.dark) { background-color: #ffffff; }
.card-shadow, .dark\:card-shadow-dark { box-shadow: none !important; border: 1px solid rgba(128, 128, 128, 0.16); border-radius: 4px; }
header { box-shadow: none !important; border-bottom: 1px solid rgba(128, 128, 128, 0.16); }
.markdown-body { line-height: 1.85; }`;
      await model.updateOne({ themeId: 'minimal-mono' }, {
        version: '1.1.0', customCss: original, config: { fontFamily: 'Georgia' },
      });
      await model.updateOne({ themeId: 'vanblog-v2' }, {
        version: '2.0.1', customCss: 'body { color: #123456 }',
        manifest: { layout: { shell: 'studio', header: 'studio', cardColumns: 2 } },
        config: { accentColor: '#006644' },
      });
      await themes.ensureBuiltinThemes();
      await themes.ensureBuiltinThemes();
      const active = await themes.getPublicActiveThemePayload();
      expect(active.themeId).toBe('minimal-mono');
      expect(active.compiledCss).toContain('html:not(.dark) body');
      expect(active.compiledCss).toContain('Georgia');
      expect(await themes.exportThemePackage('vanblog-v2')).toMatchObject({
        customCss: 'body { color: #123456 }',
        config: { accentColor: '#006644' },
        manifest: { layout: { shell: 'studio', header: 'studio', cardColumns: 1, authorSidebar: true } },
      });
    } finally {
      conn.sqlite.close();
    }
  });

  it.each(['default', 'nordic-calm', 'midnight-ocean', 'fluid-glass'])('preserves installed %s and its customizations on upgrade', async themeId => {
    const conn = createSqliteConnection(':memory:');
    try {
      const model = createSqliteModel(conn.db, SQLITE_TABLE_MAPPINGS.find(m => m.name === 'Theme')!);
      const provider = new ThemeProvider(model, { activeAll: () => {} } as any);
      await model.create({
        ...THEME_SEEDS.find(seed => seed.themeId === themeId), active: true,
        customCss: '.local { color: olive }', config: { fontFamily: 'Georgia' },
      });
      const installed = await provider.listThemes();
      expect(installed).toHaveLength(16);
      expect(installed.filter(theme => theme.active).map(theme => theme.themeId)).toEqual([themeId]);
      const theme = await provider.getPublicActiveThemePayload();
      expect(theme.themeId).toBe(themeId);
      expect(theme.compiledCss).toContain('.local');
      expect(theme.config).toMatchObject({ fontFamily: 'Georgia' });
      await provider.activateTheme('vanblog-v2');
      await provider.activateTheme(themeId);
      expect((await provider.getActiveTheme()).themeId).toBe(themeId);
    } finally {
      conn.sqlite.close();
    }
  });

  it('adds headers to old builtins and round trips academic configuration through a package', async () => {
    const conn = createSqliteConnection(':memory:');
    const model = createSqliteModel(conn.db, SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Theme')!);
    const provider = new ThemeProvider(model, { activeAll: () => {} } as any);
    try {
      await provider.activateTheme('next-scholar');
      const old = await provider.getActiveTheme();
      await model.updateOne({ themeId: old.themeId }, {
        manifest: { ...old.manifest, layout: { shell: 'next-rail' } },
        customCss: '.my-local-rule { color: navy; }',
      });
      const migrated = await provider.getPublicActiveThemePayload();
      expect(migrated.themeId).toBe('next-scholar');
      expect(migrated.layout.header).toBe('sidebar');
      expect(migrated.compiledCss).toContain('.my-local-rule');
      const themes = await provider.listThemes();
      expect(new Set(themes.map(t => t.manifest.layout.header)).size).toBe(15);
      await provider.updateTheme('research-folio', { config: { affiliation: 'Lab', cvUrl: '/cv.pdf' } });
      const pkg = await provider.exportThemePackage('research-folio');
      await provider.importThemePackage({ package: { ...pkg, themeId: 'my-lab' } });
      await provider.activateTheme('my-lab');
      const live = await provider.getPublicActiveThemePayload();
      expect(live.layout).toMatchObject({ shell: 'academic', header: 'academic' });
      expect(live.config).toMatchObject({ affiliation: 'Lab', cvUrl: '/cv.pdf' });
    } finally {
      conn.sqlite.close();
    }
  });

  it('seeds builtin plugins, installs custom sandboxed hook plugin, and runs hooks', async () => {
    const conn = createSqliteConnection(':memory:');
    const PluginModel = createSqliteModel(
      conn.db,
      SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Plugin')!,
    );
    const pluginProvider = new PluginProvider(PluginModel);
    const plugins = await pluginProvider.listPlugins();
    expect(plugins.length).toBeGreaterThanOrEqual(12);
    for (const plugin of plugins) {
      expect(plugin.author).toBe('Mereith');
      expect(plugin.manifest?.i18n?.['zh-CN']?.name).toBeTruthy();
      expect(plugin.manifest?.i18n?.en?.name).toBeTruthy();
      expect(plugin.manifest?.i18n?.['zh-TW']?.name).toBeTruthy();
    }

    await pluginProvider.installCustomPlugin({
      pluginId: 'hello-hook',
      name: 'Hello Hook',
      enabled: true,
      manifest: { hooks: ['afterCreateArticle'], articleBottomHtml: '<div class="plugin-slot">Hi</div>' },
      script: 'return { greeted: payload.title };',
    });

    const results = await pluginProvider.runHook('afterCreateArticle', { title: 'Demo' });
    expect(results.find((r) => r.pluginId === 'hello-hook')?.output).toEqual({ greeted: 'Demo' });

    const slots = await pluginProvider.getPublicFrontendSlots();
    expect(slots.articleBottom).toContain('<div class="plugin-slot">Hi</div>');
    expect(slots.bodyEnd.some((s) => s.includes('vanblog-reading-progress'))).toBe(true);
    expect(slots.bodyEnd.some((s) => s.includes('vanblog-image-lightbox'))).toBe(true);
    expect(slots.bodyEnd.some((s) => s.includes('vanblog-seo-jsonld'))).toBe(true);
    conn.sqlite.close();
  });

  it('creates and restores article revision snapshots', async () => {
    const conn = createSqliteConnection(':memory:');
    const RevisionModel = createSqliteModel(
      conn.db,
      SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'ArticleRevision')!,
    );
    const ArticleModel = createSqliteModel(
      conn.db,
      SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Article')!,
    );
    const DraftModel = createSqliteModel(
      conn.db,
      SQLITE_TABLE_MAPPINGS.find((m) => m.name === 'Draft')!,
    );

    await ArticleModel.create({ id: 1, title: 'V2 Title', content: 'V2 Body', category: 'Tech', tags: [] });
    const revProvider = new RevisionProvider(RevisionModel, ArticleModel, DraftModel);
    const snap = await revProvider.createSnapshot({
      targetType: 'article',
      targetId: 1,
      title: 'V1 Title',
      content: 'V1 Body',
      summary: 'Initial version',
    });

    const restored = await revProvider.restoreRevision(snap.id);
    expect(restored.title).toBe('V1 Title');
    expect(restored.content).toBe('V1 Body');

    const history = await revProvider.listRevisions('article', 1);
    expect(history.length).toBe(2); // V1 + auto-backup of V2 before restore
    conn.sqlite.close();
  });
});
