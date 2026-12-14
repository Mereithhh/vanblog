import { Command } from 'cmdk';
import {
  FileText,
  Globe,
  Image,
  LayoutDashboard,
  MessageSquare,
  Moon,
  Palette,
  PenLine,
  Plug,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAdminLocale } from '@/lib/i18n';
import { useAdminTheme } from '@/lib/theme';

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { locale, setLocale, t } = useAdminLocale();
  const { cycleMode } = useAdminTheme();
  const [articles, setArticles] = useState<any[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    api
      .getArticles({ page: 1, pageSize: 10 })
      .then((res) => setArticles(res?.data?.articles || []))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-[2px] pt-[10dvh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        data-testid="command-palette"
        className="w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Menu" className="w-full">
          <div className="flex items-center border-b border-border px-3">
            <Command.Input
              autoFocus
              placeholder={t('searchPlaceholder')}
              className="flex h-11 min-w-0 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-[min(20rem,70dvh)] overflow-y-auto overscroll-contain p-2 text-sm">
            <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
              No matching commands
            </Command.Empty>

            <Command.Group heading="Quick Actions" className="px-1 py-1 text-[11px] font-semibold text-muted-foreground">
              <Command.Item
                onSelect={() => go('/agent')}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#3465ef]" />
                <span>VanBlog Agent</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go('/article?new=1')}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
              >
                <PenLine className="h-4 w-4" />
                <span>{t('quickNewArticle')}</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  const next = locale === 'zh-CN' ? 'en' : locale === 'en' ? 'zh-TW' : 'zh-CN';
                  setLocale(next);
                  onOpenChange(false);
                }}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
              >
                <Globe className="h-4 w-4" />
                <span>Switch Language (简 / EN / 繁)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  const m = cycleMode();
                  toast.success(`Theme: ${m}`);
                  onOpenChange(false);
                }}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
              >
                <Moon className="h-4 w-4" />
                <span>Toggle Light / Dark / Auto</span>
              </Command.Item>
              <Command.Item
                onSelect={async () => {
                  onOpenChange(false);
                  await api.activeISR();
                  toast.success('ISR revalidation triggered');
                }}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Trigger Full Site ISR</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Navigation" className="px-1 py-1 text-[11px] font-semibold text-muted-foreground">
              {[
                { label: t('dashboard'), to: '/welcome', Icon: LayoutDashboard },
                { label: t('articles'), to: '/article', Icon: FileText },
                { label: t('comments'), to: '/site/comment', Icon: MessageSquare },
                { label: t('media'), to: '/static/img', Icon: Image },
                { label: t('themes'), to: '/site/theme', Icon: Palette },
                { label: t('plugins'), to: '/site/plugin', Icon: Plug },
                { label: t('tabAi'), to: '/site/setting?tab=ai', Icon: Sparkles },
                { label: t('settings'), to: '/site/setting', Icon: Settings },
              ].map(({ label, to, Icon }) => (
                <Command.Item
                  key={to}
                  onSelect={() => go(to)}
                  className="flex items-center gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span>{label}</span>
                </Command.Item>
              ))}
            </Command.Group>

            {articles.length > 0 && (
              <Command.Group heading="Recent Articles" className="px-1 py-1 text-[11px] font-semibold text-muted-foreground">
                {articles.map((art) => (
                  <Command.Item
                    key={art.id}
                    onSelect={() => go(`/editor?type=article&id=${art.id}`)}
                    className="flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-foreground aria-selected:bg-muted cursor-pointer"
                  >
                    <span className="truncate">{art.title}</span>
                    <span className="text-[11px] text-muted-foreground">{art.category}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
