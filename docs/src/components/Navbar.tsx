import { ArrowUpRight, Github, Globe, Menu, Moon, Search, Sun, X } from 'lucide-react';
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
    { label: isEn ? 'Documentation' : '文档', to: `${prefix}/guide/get-started` },
    { label: isEn ? 'Themes' : '主题市场', to: `${prefix}/marketplace/themes` },
    { label: isEn ? 'Plugins' : '插件市场', to: `${prefix}/marketplace/plugins` },
    { label: isEn ? 'WebMCP & GEO' : 'WebMCP & GEO', to: `${prefix}/features/webmcp-geo` },
    { label: isEn ? 'Changelog' : '更新日志', to: '/changelog' },
  ];

  const switchLocale = () => {
    const p = location.pathname;
    if (isEn) {
      navigate(p.replace(/^\/en/, '') || '/');
    } else {
      navigate(p === '/' ? '/en/' : `/en${p}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-3 sm:px-8">
        <div className="flex items-center gap-4 xl:gap-8">
          <Link to={isEn ? '/en/' : '/'} className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="VanBlog" className="h-5 w-5" />
            <span className="text-[15px] font-semibold tracking-tight">VanBlog</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              2.2.1
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 text-[13px]">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.to.replace(/\/$/, ''));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-1.5 transition ${
                    active
                      ? 'font-semibold text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="docs-search-btn" aria-label={isEn ? "Search" : "搜索"}
            onClick={onOpenSearch}
            className="flex h-8 items-center gap-2.5 border border-border bg-card px-2.5 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground transition cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Search' : '搜索'}</span>
            <kbd className="hidden sm:inline font-mono text-[10px] text-muted-foreground/80">⌘K</kbd>
          </button>

          <button
            type="button"
            data-testid="docs-locale-btn"
            onClick={switchLocale}
            className="inline-flex h-8 items-center gap-1 border border-border bg-card px-2.5 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground transition cursor-pointer"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5" />
            <span className="font-mono">{isEn ? '中文' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center border border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground transition cursor-pointer"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <a
            href="https://blog-demo.mereith.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex h-8 items-center gap-1 border border-border bg-card px-2.5 text-xs text-foreground hover:bg-muted transition"
          >
            <span>{isEn ? 'Demo' : '演示站'}</span>
            <ArrowUpRight className="h-3 w-3 text-muted-foreground" />
          </a>

          <a
            href="https://github.com/Mereithhh/vanblog"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center border border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground transition"
          >
            <Github className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu" aria-expanded={mobileOpen}
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center border border-border bg-card"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain border-t border-border bg-card px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-2 py-2 text-sm text-foreground hover:bg-muted"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://blog-demo.mereith.com"
            target="_blank"
            rel="noopener noreferrer"
            className="block px-2 py-2 text-sm font-semibold text-accent"
          >
            {isEn ? 'Open Live Demo ↗' : '打开在线演示站 ↗'}
          </a>
        </div>
      )}
    </header>
  );
}
