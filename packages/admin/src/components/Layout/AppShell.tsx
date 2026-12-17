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
  PanelRight,
  Plug,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  Sun,
  Workflow,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, setToken } from '@/lib/api';
import { ADMIN_LOCALES, useAdminLocale } from '@/lib/i18n';
import { useAdminTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { AgentSplitDock } from '@/components/Agent/AgentWorkspace';
import { useAgentSession } from '@/lib/agentContext';
import { availableRelease, updateSettings } from '@/lib/releases';
import { FeedbackButton, UpdateNotice } from './StudioHelp';
import { CommandPalette } from './CommandPalette';
import { AgentDrawer } from './AgentDrawer';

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
  const { dockOpen, setDockOpen, dockToSide } = useAgentSession();

  const menuTrigger = useRef<HTMLButtonElement>(null);
  const desktop = useMediaQuery('(min-width: 64rem)');
  useEffect(() => {
    if (desktop || cmdOpen) setMobileOpen(false);
  }, [desktop, cmdOpen]);
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const panel = mobileOpen ? '#admin-menu' : '.admin-sidebar';
    const follow = () => {
      const current = document.querySelector<HTMLElement>(panel + ' nav [aria-current]');
      if (!current) return;
      const area = current.closest('nav')!;
      const rect = current.getBoundingClientRect();
      const box = area.getBoundingClientRect();
      if (rect.bottom > box.bottom || rect.top < box.top) {
        area.scrollTop += rect.top - box.top - (box.height - rect.height) / 2;
      }
    };
    // Wait for the mobile portal to mount before measuring its scroll area.
    const frame = requestAnimationFrame(follow);
    window.addEventListener('resize', follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', follow);
    };
  }, [mobileOpen, desktop, location.pathname, location.search]);
  const isCollaborator = meta?.user?.type === 'collaborator';
  const version = meta?.version || '';
  const latest = !isCollaborator && availableRelease(version, meta?.latestVersion);

  const navGroups = [
    {
      label: t('navWorkspace'),
      items: [
        ...(!isCollaborator
          ? [
              { to: '/welcome', label: t('dashboard'), icon: LayoutDashboard },
              { to: '/agent', label: 'VanBlog Agent', icon: Sparkles },
            ]
          : []),
        { to: '/article', label: t('articles'), icon: FileText },
        { to: '/draft', label: t('drafts'), icon: FileEdit },
        { to: '/static/img', label: t('media'), icon: Image },
        ...(!isCollaborator
          ? [
              {
                to: '/moment',
                label: locale === 'en' ? 'Notes' : locale === 'zh-TW' ? '動態' : '动态',
                icon: FileEdit,
              },
              { to: '/site/comment', label: t('comments'), icon: MessageSquare },
            ]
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
    <div className="admin-nav flex h-full flex-col bg-card px-4 py-3 lg:px-3">
      <div className="shrink-0 space-y-3 pb-3">
        <div className="flex min-h-11 items-center justify-between pl-2">
          <Link to={isCollaborator ? '/article' : '/welcome'} onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
            <svg aria-hidden="true" viewBox="0 0 36 36" width="28" height="28">
              <path d="M1 4H11L18 20.3333 13 32Z" fill="#3465ef" />
              <path d="M14.5 4H23.5L19 14.5ZM27 4H35L23 32H15Z" fill="currentColor" />
            </svg>
            <span className="text-lg font-semibold tracking-tight">VanBlog</span>
          </Link>
          {latest ? (
            <Link to={updateSettings} title={t('newRelease') + ' ' + latest} aria-label={t('viewUpdate') + ' ' + latest}
              className="mr-auto ml-2 inline-flex items-center gap-1 text-xs text-[#275adb] hover:underline dark:text-[#a8c0ff]">
              {version}<span className="size-1.5 rounded-full bg-current" />
            </Link>
          ) : <span className="mr-auto ml-2 text-xs text-muted-foreground">{version}</span>}
          <button
            type="button"
            aria-label={t('closeMenu')}
            data-menu-close
            className="lg:hidden grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            onClick={() => setMobileOpen(false)}
          >
            <X className="size-5" />
          </button>
        </div>

        <button
          type="button"
          data-testid="cmd-k-trigger"
          onClick={() => setCmdOpen(true)}
          className="flex w-full min-h-11 lg:min-h-9 items-center justify-between rounded-lg border border-border bg-muted/60 px-3 py-2 text-[13px] text-muted-foreground hover:bg-muted transition cursor-pointer"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{t('searchPlaceholder')}</span>
          </span>
          <kbd className="hidden lg:block rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          data-testid="agent-drawer-trigger"
          onClick={() => {
            setMobileOpen(false);
            if (location.pathname.startsWith('/agent')) {
              dockToSide();
            } else {
              setDockOpen(!dockOpen);
            }
          }}
          className={cn(
            'flex w-full min-h-11 lg:min-h-9 items-center justify-between rounded-lg border px-3 py-2 text-[13px] font-medium transition cursor-pointer',
            dockOpen && !location.pathname.startsWith('/agent')
              ? 'border-[#3465ef] bg-[#3465ef] text-white dark:border-[#729aff] dark:bg-[#729aff] dark:text-slate-950'
              : 'border-[#3465ef]/30 bg-[#3465ef]/8 text-[#275adb] dark:border-[#729aff]/30 dark:bg-[#729aff]/12 dark:text-[#a8c0ff] hover:bg-[#3465ef]/14',
          )}
        >
          <span className="flex items-center gap-1.5 truncate">
            <PanelRight className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {locale === 'en'
                ? 'Chat in sidebar'
                : locale === 'zh-TW'
                  ? '邊寫邊問 AI'
                  : '边写边问 AI'}
            </span>
          </span>
          <kbd
            className={cn(
              'hidden lg:block rounded border px-1.5 py-0.5 font-mono text-[10px]',
              dockOpen && !location.pathname.startsWith('/agent')
                ? 'border-white/30 bg-white/15 text-white dark:border-slate-950/30 dark:bg-slate-950/15 dark:text-slate-950'
                : 'border-[#3465ef]/30 bg-card/80',
            )}
          >
            ⌘J
          </kbd>
        </button>
      </div>
      <nav className="flex-1 min-h-0 space-y-5 overflow-y-auto overscroll-contain py-2">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center min-h-11 lg:min-h-9 gap-3 rounded-lg px-3 py-2 text-[15px] lg:text-[13.5px] transition-colors',
                      active
                        ? 'bg-[#3465ef]/10 text-[#275adb] dark:bg-[#729aff]/15 dark:text-[#a8c0ff] font-semibold'
                        : 'text-foreground/75 hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="size-[18px] lg:size-4 shrink-0" />
                    <span className="min-w-0 text-pretty">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="admin-nav-footer shrink-0 border-t border-border pt-2">
        <div className="grid grid-cols-3 gap-1">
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
          <FeedbackButton version={version} />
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

  // Editor and Full-Screen Agent routes get a clean full-bleed viewport layout
  const isAgentRoute = location.pathname.startsWith('/agent');
  const isFullBleedRoute =
    location.pathname.startsWith('/editor') ||
    location.pathname.startsWith('/code') ||
    isAgentRoute;

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="admin-sidebar hidden lg:block w-60 shrink-0 border-r border-border sticky top-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="admin-scrim fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm dark:bg-black/60" />
          <Dialog.Content
            id="admin-menu"
            aria-describedby={undefined}
            onOpenAutoFocus={event => {
              event.preventDefault();
              document.querySelector<HTMLButtonElement>('#admin-menu [data-menu-close]')?.focus({ preventScroll: true });
            }}
            onCloseAutoFocus={event => {
              event.preventDefault();
              if (!desktop && !cmdOpen) menuTrigger.current?.focus({ preventScroll: true });
            }}
            className="admin-drawer fixed top-0 left-0 z-50 h-dvh w-[22rem] max-w-[88vw] rounded-r-3xl overflow-hidden bg-card shadow-2xl"
          >
            <Dialog.Title className="sr-only">VanBlog Studio</Dialog.Title>
            {sidebarContent}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Main Content */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0',
          isFullBleedRoute && 'h-dvh overflow-hidden',
        )}
      >
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/90 backdrop-blur px-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
            ref={menuTrigger}
            aria-label="Menu" aria-controls="admin-menu" aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="whitespace-nowrap text-sm font-semibold">VanBlog<span className="max-[350px]:hidden"> Studio</span></span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-vanblog-admin-locale-mobile={locale}
              onClick={cycleLocale}
              className="min-h-11 min-w-11 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              {currentLocaleObj.shortLabel}
            </button>
            <button
              type="button"
              data-testid="agent-drawer-trigger-mobile"
              onClick={() => {
                if (isAgentRoute) dockToSide();
                else setDockOpen(true);
              }}
              className="grid size-11 place-items-center rounded-lg text-[#275adb] dark:text-[#a8c0ff] hover:bg-muted cursor-pointer"
              aria-label="VanBlog Agent"
            >
              <Sparkles className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main
          className={cn(
            'flex-1 min-w-0',
            isFullBleedRoute
              ? 'p-0 min-h-0 overflow-hidden'
              : 'p-4 md:p-6 lg:p-8 max-w-[1360px] w-full mx-auto',
          )}
        >
          {latest && !isFullBleedRoute && location.pathname !== '/site/setting' && (
            <UpdateNotice current={version} latest={latest} />
          )}
          {children}
        </main>
      </div>

      {/* Desktop non-blocking resizable split pane (no backdrop overlay!) */}
      {desktop && dockOpen && !isAgentRoute && <AgentSplitDock />}

      {/* Mobile bottom-sheet drawer */}
      {!desktop && !isAgentRoute && (
        <AgentDrawer open={dockOpen} onOpenChange={setDockOpen} />
      )}

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
}
