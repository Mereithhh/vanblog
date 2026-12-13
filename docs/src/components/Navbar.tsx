import { BookOpen, ExternalLink, Github, Globe, Menu, Moon, Palette, Plug, Search, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export function Navbar({
  isEn,
  dark,
  onToggleDark,
  onOpenSearch,
}: {
  isEn: boolean;
  dark: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const prefix = isEn ? '/en' : '';
  const navItems = [
    { label: isEn ? 'Docs' : '文档', to: `${prefix}/guide/get-started`, icon: BookOpen },
    { label: isEn ? 'Themes' : '主题市场', to: `${prefix}/marketplace/themes`, icon: Palette },
    { label: isEn ? 'Plugins' : '插件市场', to: `${prefix}/marketplace/plugins`, icon: Plug },
    { label: isEn ? 'v2.0 GEO & WebMCP' : 'v2.0 特性', to: `${prefix}/features/webmcp-geo` },
    { label: isEn ? 'Changelog' : '更新日志', to: '/changelog' },
  ];

  const switchLocale = () => {
    const p = location.pathname;
    if (isEn) {
      const target = p.replace(/^\/en/, '') || '/';
      navigate(target);
    } else {
      const target = p === '/' ? '/en/' : `/en${p}`;
      navigate(target);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to={isEn ? '/en/' : '/'} className="flex items-center gap-2.5 font-semibold tracking-tight">
            <img src="/logo.svg" alt="VanBlog" className="h-6 w-6 rounded-md" />
            <span className="text-[15px]">VanBlog</span>
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              v2.0
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-[13px] font-medium">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.to.replace(/\/$/, ''));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-md px-3 py-1.5 transition ${
                    active
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="docs-search-btn"
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Search docs, themes...' : '搜索文档、主题、插件…'}</span>
            <kbd className="hidden sm:inline rounded border border-border bg-muted px-1 py-0.2 text-[10px] font-mono">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            data-testid="docs-locale-btn"
            onClick={switchLocale}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition cursor-pointer"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{isEn ? '中文' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <a
            href="https://blog-demo.mereith.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition"
          >
            <span>{isEn ? 'Live Demo' : '演示站'}</span>
            <ExternalLink className="h-3 w-3 opacity-60" />
          </a>

          <a
            href="https://github.com/Mereithhh/vanblog"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground transition"
          >
            <Github className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://blog-demo.mereith.com"
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg px-3 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-400"
          >
            {isEn ? 'Open Live Demo →' : '打开在线演示站 →'}
          </a>
        </div>
      )}
    </header>
  );
}
