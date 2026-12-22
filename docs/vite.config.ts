import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { stripFrontmatter } from './src/lib/frontmatter';
import { homepage, pageTitle, shareCard, siteOrigin } from './src/lib/siteCopy';
import { defineConfig, type Plugin } from 'vite';
import catalog from './public/marketplace/themes.json';

function emitBuildMeta(): Plugin {
  const buildId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: 'vanblog-docs-build-meta',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'build-meta.json',
        source: JSON.stringify({ buildId, builtAt: new Date().toISOString() }, null, 2) + '\n',
      });
    },
  };
}

const { version } = JSON.parse(readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'));

function renderPage(html: string, locale: keyof typeof homepage, slug = '', meta?: Record<string, string>) {
  const title = meta ? pageTitle(meta.title) : homepage[locale].title;
  const description = meta?.description || homepage[locale].description;
  const url = siteOrigin + (locale === 'en' ? '/en/' : '/') + slug;
  const card = shareCard(slug, version);
  const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const json = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
  if (meta) {
    const schema = {
      '@context': 'https://schema.org', '@type': card.type === 'article' ? 'BlogPosting' : slug === 'blog' ? 'Blog' : 'WebPage',
      headline: meta.title, description, url, image: card.image, inLanguage: locale,
      author: { '@type': 'Person', name: 'Mereith' },
    };
    html = html.replace(/(<script type="application\/ld\+json">)[\s\S]*?<\/script>/,
      (_, start) => start + json(schema) + '</script>');
  }
  return html
    .replaceAll('__VANBLOG_VERSION__', version)
    .replaceAll('__SITE_LOCALE__', locale === 'zh' ? 'zh-CN' : 'en')
    .replaceAll('__SITE_URL__', url)
    .replaceAll('__ZH_URL__', siteOrigin + '/' + slug)
    .replaceAll('__EN_URL__', siteOrigin + '/en/' + slug)
    .replaceAll('__OG_TYPE__', card.type)
    .replaceAll('__OG_IMAGE__', card.image)
    .replaceAll('__SITE_TITLE__', () => escape(title))
    .replaceAll('__SITE_DESCRIPTION__', () => escape(description))
    .replaceAll('__JSON_DESCRIPTION__', () => json(description));
}

function siteCopy(): Plugin {
  let template = '';
  return {
    name: 'vanblog-site-copy',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      if (ctx.bundle) template = html;
      return renderPage(html, ctx.originalUrl?.startsWith('/en/') ? 'en' : 'zh');
    },
    generateBundle() {
      // Link previews fetch HTML before the client router runs.
      if (!template) return;
      this.emitFile({ type: 'asset', fileName: 'en/index.html', source: renderPage(template, 'en') });
      for (const locale of ['zh', 'en'] as const) {
        const prefix = locale === 'en' ? 'en/' : '';
        const dir = path.resolve(__dirname, prefix + 'blog');
        const files = readdirSync(dir).filter(name => name.endsWith('.md')).map(name => 'blog/' + name);
        for (const file of [...files, 'features/ai-mcp.md', 'features/editor.md']) {
          const { meta } = stripFrontmatter(readFileSync(path.resolve(__dirname, prefix + file), 'utf8'));
          const slug = file === 'blog/README.md' ? 'blog' : file.slice(0, -3);
          this.emitFile({
            type: 'asset', fileName: prefix + slug + '/index.html',
            source: renderPage(template, locale, slug, meta),
          });
        }
      }
    },
  };
}

export default defineConfig({
  define: {
    __VANBLOG_VERSION__: JSON.stringify(version),
    // Keep registry order without shipping the installer configuration on the homepage.
    __THEME_SHOWCASE__: JSON.stringify({
      count: catalog.themes.length,
      featured: catalog.themes
        .filter(t => ['studio', 'motion', 'gallery'].includes(t.shell))
        .map(t => ({ id: t.themeId, shell: t.shell, zh: t.name, en: t.manifest.i18n.en.name })),
    }),
  },
  plugins: [react(), tailwindcss(), emitBuildMeta(), siteCopy()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-md': ['marked', 'highlight.js', 'dompurify'],
        },
      },
    },
  },
});
