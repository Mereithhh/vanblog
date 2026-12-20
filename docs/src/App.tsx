import { flushSync } from 'react-dom';
import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ReleaseBar, releasePath } from '../../packages/website/components/ReleaseBar';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { DocsPage } from './pages/DocsPage';
import { HomePage } from './pages/HomePage';
import { PluginMarketplacePage } from './pages/PluginMarketplacePage';
import { ThemeMarketplacePage } from './pages/ThemeMarketplacePage';

import { homepage, pageTitle, shareCard, siteOrigin } from './lib/siteCopy';
import { findDocByPath } from './lib/docsRegistry';

function AppShell() {
  const location = useLocation();
  const isEn = location.pathname === '/en' || location.pathname.startsWith('/en/');
  const home = ['/', '/index.html', '/en', '/en/', '/en/index.html'].includes(location.pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );

  useEffect(() => {
    document.documentElement.lang = isEn ? 'en' : 'zh-CN';
    const home = homepage[isEn ? 'en' : 'zh'];
    const page = findDocByPath(location.pathname);
    const title = page ? pageTitle(page.title) : home.title;
    const description = page?.description || home.description;
    const slug = page?.slug || (isEn ? 'en/' : '');
    const url = siteOrigin + '/' + slug;
    const card = shareCard(slug, __VANBLOG_VERSION__);
    const path = slug.replace(/^en\//, '');
    for (const lang of ['zh-CN', 'en']) {
      const alternate = siteOrigin + (lang === 'en' ? '/en/' : '/') + path;
      document.querySelector('link[hreflang="' + lang + '"]')?.setAttribute('href', alternate);
    }
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    for (const [key, value] of Object.entries({ title, description, url, ...card })) {
      document.querySelector('meta[property="og:' + key + '"]')?.setAttribute('content', value);
    }
  }, [isEn, location.pathname]);

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const toggleDark = () => {
    const next = !dark;
    const apply = () => {
      setDark(next);
      document.documentElement.classList.toggle('dark', next);
    };
    if (home && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => flushSync(apply));
    } else apply();
    try {
      window.localStorage.setItem('vanblog_docs_theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {home && (
        <ReleaseBar
          href={(isEn ? '/en' : '') + releasePath}
          label={isEn ? 'Move your blog to VanBlog' : '把旧博客搬到 VanBlog'}
          closeLabel={isEn ? 'Dismiss update' : '关闭更新提示'}
        />
      )}
      <Navbar
        isEn={isEn}
        dark={dark}
        onToggleDark={toggleDark}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="min-w-0 flex-1">
        <Routes>
          <Route path="/" element={<HomePage toggleDark={toggleDark} dark={dark} isEn={false} />} />
          <Route path="/index.html" element={<HomePage toggleDark={toggleDark} dark={dark} isEn={false} />} />
          <Route path="/en" element={<HomePage toggleDark={toggleDark} dark={dark} isEn={true} />} />
          <Route path="/en/" element={<HomePage toggleDark={toggleDark} dark={dark} isEn={true} />} />
          <Route path="/en/index.html" element={<HomePage toggleDark={toggleDark} dark={dark} isEn={true} />} />

          {/* Interactive Official Theme Marketplace (including legacy .html routes) */}
          <Route path="/marketplace/themes" element={<ThemeMarketplacePage dark={dark} isEn={false} />} />
          <Route path="/marketplace/themes.html" element={<ThemeMarketplacePage dark={dark} isEn={false} />} />
          <Route path="/en/marketplace/themes" element={<ThemeMarketplacePage dark={dark} isEn={true} />} />
          <Route path="/en/marketplace/themes.html" element={<ThemeMarketplacePage dark={dark} isEn={true} />} />

          {/* Interactive Official Plugin Marketplace (including legacy .html routes) */}
          <Route path="/marketplace/plugins" element={<PluginMarketplacePage isEn={false} />} />
          <Route path="/marketplace/plugins.html" element={<PluginMarketplacePage isEn={false} />} />
          <Route path="/en/marketplace/plugins" element={<PluginMarketplacePage isEn={true} />} />
          <Route path="/en/marketplace/plugins.html" element={<PluginMarketplacePage isEn={true} />} />

          {/* All Documentation Routes + Legacy VuePress .html compatibility */}
          <Route path="*" element={<DocsPage isEn={isEn} />} />
        </Routes>
      </main>

      <footer className="border-t border-border bg-card/50 py-8 text-xs text-muted-foreground">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            VanBlog · {isEn ? 'Built by' : '作者'}{' '}
            <a
              href="https://wanglu.cv"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground font-medium hover:underline"
            >
              Mereith
            </a>{' '}
            (
            <a
              href="https://www.mereith.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground hover:underline"
            >
              {isEn ? 'Personal blog' : '个人博客'}
            </a>
            ) · GPL-3.0 License
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href={isEn ? '/en/blog' : '/blog'} className="hover:text-foreground">
              {isEn ? 'Blog' : '官方博客'}
            </a>
            <a href="/llms.txt" className="hover:text-foreground">
              llms.txt
            </a>
            <a href="/marketplace/themes.json" className="hover:text-foreground">
              themes.json
            </a>
            <a href="/marketplace/plugins.json" className="hover:text-foreground">
              plugins.json
            </a>
            <a
              href="https://github.com/Mereithhh/vanblog"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} isEn={isEn} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
