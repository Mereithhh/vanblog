import {
  BookTemplate,
  Database,
  ExternalLink,
  FileCode2,
  FileEdit,
  FileText,
  Globe,
  Image,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Monitor,
  Moon,
  Palette,
  Plug,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  Sun,
  Workflow,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, setToken } from '@/lib/api';
import { ADMIN_LOCALES, useAdminLocale } from '@/lib/i18n';
import { useAdminTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { CommandPalette } from './CommandPalette';

export interface AppShellProps {
  meta?: any;
  children: React.ReactNode;
}

export function AppShell({ meta, children }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { locale, setLocale, t } = useAdminLocale();
  const { mode, cycleMode } = useAdminTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const desktop = useMediaQuery('(min-width: 64rem)');
  useEffect(() => {
    if (desktop || cmdOpen) setMobileOpen(false);
  }, [desktop, cmdOpen]);
  const isCollaborator = meta?.user?.type === 'collaborator';
  const version = meta?.version || 'v2.0.0';

  const navGroups = [
    {
      label: t('navWorkspace'),
      items: [
        ...(!isCollaborator
          ? [{ to: '/welcome', label: t('dashboard'), icon: LayoutDashboard }]
          : []),
        { to: '/article', label: t('articles'), icon: FileText },
        { to: '/draft', label: t('drafts'), icon: FileEdit },
        { to: '/static/img', label: t('media'), icon: Image },
        ...(!isCollaborator
          ? [{ to: '/site/comment', label: t('comments'), icon: MessageSquare }]
          : []),
      ],
    },
    ...(!isCollaborator
      ? [
          {
            label: t('navEcosystem'),
            items: [
              { to: '/site/theme', label: t('themes'), icon: Palette },
              { to: '/site/plugin', label: t('plugins'), icon: Plug },
              { to: '/site/setting?tab=ai', label: t('tabAi'), icon: Sparkles },
            ],
          },
          {
            label: t('navSystem'),
            items: [
              { to: '/site/setting', label: t('settings'), icon: Settings },
              { to: '/site/data', label: t('dataManage'), icon: Database },
              { to: '/site/template', label: t('templates'), icon: BookTemplate },
              { to: '/site/customPage', label: t('customPages'), icon: FileCode2 },
              { to: '/site/pipeline', label: t('pipelines'), icon: Workflow },
              { to: '/site/log', label: t('logs'), icon: ScrollText },
            ],
          },
        ]
      : []),
  ];

  const isActive = (to: string) => {
    const [path, query] = to.split('?');
    if (query) {
      return location.pathname === path && location.search.includes(query);
    }
    if (path === '/site/setting' && location.search.includes('tab=ai')) return false;
    return location.pathname === path;
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setToken('');
    toast.success(t('logout'));
    navigate('/user/login', { replace: true });
  };

  const cycleLocale = () => {
    const idx = ADMIN_LOCALES.findIndex((l) => l.code === locale);
    const next = ADMIN_LOCALES[(idx + 1) % ADMIN_LOCALES.length];
    setLocale(next.code);
  };

  const currentLocaleObj = ADMIN_LOCALES.find((l) => l.code === locale) || ADMIN_LOCALES[0];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-card px-3 py-3">
      <div className="flex-1 min-h-0 space-y-3 overflow-y-auto overscroll-contain pr-0.5">
        <div className="flex items-center justify-between px-2">
          <Link to={isCollaborator ? '/article' : '/welcome'} className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold">
              V
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight leading-none">VanBlog</div>
              <div className="text-[10px] font-mono text-muted-foreground mt-0.5">{version}</div>
            </div>
          </Link>
          <button
            type="button"
            aria-label={t('closeMenu')}
            className="lg:hidden rounded-md p-1 text-muted-foreground hover:bg-muted"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          data-testid="cmd-k-trigger"
          onClick={() => setCmdOpen(true)}
          className="flex w-full items-center justify-between rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted transition cursor-pointer"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{t('searchPlaceholder')}</span>
          </span>
          <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>

        <nav className="space-y-3 pb-2">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 lg:py-1 text-[13px] transition-colors',
                        active
                          ? 'bg-primary text-primary-foreground font-medium'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-border pt-3 space-y-1">
        <div className="grid grid-cols-2 gap-1">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{t('visitBlog')}</span>
          </a>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Info className="h-3.5 w-3.5" />
            <span>{t('about')}</span>
          </Link>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1">
          <button
            type="button"
            data-vanblog-admin-locale={locale}
            onClick={cycleLocale}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{currentLocaleObj.label}</span>
          </button>
          <button
            type="button"
            onClick={cycleMode}
            title={`Theme: ${mode}`}
            className="flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            {mode === 'dark' ? (
              <Moon className="h-3.5 w-3.5" />
            ) : mode === 'light' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Monitor className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title={t('logout')}
            className="flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  // Editor page gets a clean full-bleed layout without sidebar clutter on small viewports
  const isEditorRoute = location.pathname.startsWith('/editor') || location.pathname.startsWith('/code');

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-border sticky top-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-72 max-w-[88vw] border-r border-border shadow-2xl">
            <Dialog.Title className="sr-only">VanBlog Studio</Dialog.Title>
            {sidebarContent}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Main Content */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0',
          isEditorRoute && 'h-dvh overflow-hidden',
        )}
      >
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between border-b border-border bg-card/90 backdrop-blur px-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
            aria-label="Menu" aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold">VanBlog Studio</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-vanblog-admin-locale-mobile={locale}
              onClick={cycleLocale}
              className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              {currentLocaleObj.shortLabel}
            </button>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main
          className={cn(
            'flex-1 min-w-0',
            isEditorRoute
              ? 'p-0 min-h-0 overflow-hidden'
              : 'p-4 md:p-6 lg:p-8 max-w-[1360px] w-full mx-auto',
          )}
        >
          {children}
        </main>
      </div>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}
