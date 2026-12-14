import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { homepage } from './src/lib/siteCopy';
import { defineConfig, type Plugin } from 'vite';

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

function renderHome(html: string, locale: keyof typeof homepage) {
  const { title, description } = homepage[locale];
  const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  return html
    .replaceAll('__VANBLOG_VERSION__', version)
    .replaceAll('__SITE_LOCALE__', locale === 'zh' ? 'zh-CN' : 'en')
    .replaceAll('__SITE_URL__', 'https://vanblog.mereith.com/' + (locale === 'zh' ? '' : 'en/'))
    .replaceAll('__SITE_TITLE__', () => escape(title))
    .replaceAll('__SITE_DESCRIPTION__', () => escape(description))
    .replaceAll('__JSON_DESCRIPTION__', () => JSON.stringify(description).replaceAll('<', '\\u003c'));
}

function siteCopy(): Plugin {
  let english = '';
  return {
    name: 'vanblog-site-copy',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      // Share previews and search crawlers may not execute the client-side router.
      if (ctx.bundle) english = renderHome(html, 'en');
      return renderHome(html, ctx.originalUrl?.startsWith('/en/') ? 'en' : 'zh');
    },
    generateBundle() {
      if (english) this.emitFile({ type: 'asset', fileName: 'en/index.html', source: english });
    },
  };
}

export default defineConfig({
  define: { __VANBLOG_VERSION__: JSON.stringify(version) },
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
