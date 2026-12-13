import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnnouncementModal } from './components/AnnouncementModal';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { DocsPage } from './pages/DocsPage';
import { HomePage } from './pages/HomePage';
import { PluginMarketplacePage } from './pages/PluginMarketplacePage';
import { ThemeMarketplacePage } from './pages/ThemeMarketplacePage';

function AppShell() {
  const location = useLocation();
  const isEn = location.pathname === '/en' || location.pathname.startsWith('/en/');
  const [searchOpen, setSearchOpen] = useState(false);
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );

  useEffect(() => {
    document.documentElement.lang = isEn ? 'en' : 'zh-CN';
  }, [isEn]);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      window.localStorage.setItem('vanblog_docs_theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar
        isEn={isEn}
        dark={dark}
        onToggleDark={toggleDark}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage isEn={false} />} />
          <Route path="/index.html" element={<HomePage isEn={false} />} />
          <Route path="/en" element={<HomePage isEn={true} />} />
          <Route path="/en/" element={<HomePage isEn={true} />} />
          <Route path="/en/index.html" element={<HomePage isEn={true} />} />

          {/* Interactive Official Theme Marketplace (including legacy .html routes) */}
          <Route path="/marketplace/themes" element={<ThemeMarketplacePage isEn={false} />} />
          <Route path="/marketplace/themes.html" element={<ThemeMarketplacePage isEn={false} />} />
          <Route path="/en/marketplace/themes" element={<ThemeMarketplacePage isEn={true} />} />
          <Route path="/en/marketplace/themes.html" element={<ThemeMarketplacePage isEn={true} />} />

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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            VanBlog v2.0.0 · Crafted &amp; Maintained by{' '}
            <a
              href="https://www.mereith.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground font-medium hover:underline"
            >
              Mereith
            </a>{' '}
            · GPL-3.0 License
          </div>
          <div className="flex items-center gap-4">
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
      <AnnouncementModal isEn={isEn} />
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
