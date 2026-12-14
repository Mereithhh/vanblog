import { ArrowUpCircle, ArrowUpRight, Bug, Lightbulb, MessageSquarePlus, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '@/components/ui';
import { useAdminLocale } from '@/lib/i18n';
import { feedbackUrl, issuesUrl, releasesUrl, updateSettings } from '@/lib/releases';
import { cn } from '@/lib/utils';

export function UpdateNotice({ current, latest }: { current: string; latest: string }) {
  const { t } = useAdminLocale();
  const key = 'vanblog.dismissedRelease';
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  if (dismissed === latest) return null;
  return (
    <aside
      data-testid="update-notice"
      className="mb-5 flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm"
    >
      <ArrowUpCircle className="size-5 shrink-0 text-[#275adb] dark:text-[#a8c0ff]" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-semibold">
          {t('newRelease')} {latest}
        </span>
        <span className="text-xs text-muted-foreground">
          {t('runningVersion')} {current}
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:ml-auto">
          <a
            className="inline-flex items-center gap-1 hover:underline"
            href={releasesUrl + latest}
            target="_blank"
            rel="noreferrer"
          >
            {t('releaseNotes')} <ArrowUpRight className="size-3.5" />
          </a>
          <Link
            className="font-medium text-[#275adb] hover:underline dark:text-[#a8c0ff]"
            to={updateSettings}
          >
            {t('viewUpdate')}
          </Link>
        </div>
      </div>
      <button
        type="button"
        aria-label={t('dismissRelease')}
        title={t('dismissRelease')}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted"
        onClick={() => {
          setDismissed(latest);
          try {
            localStorage.setItem(key, latest);
          } catch {
            /* In-memory dismissal still works. */
          }
        }}
      >
        <X className="size-4" />
      </button>
    </aside>
  );
}

export function FeedbackButton({ version, editor = false }: { version: string; editor?: boolean }) {
  const [open, setOpen] = useState(false);
  const { t } = useAdminLocale();
  return (
    <>
      <button
        type="button"
        data-testid={editor ? 'editor-feedback' : 'feedback-trigger'}
        aria-label={t('feedback')}
        title={t('feedback')}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex cursor-pointer items-center justify-center gap-1 rounded-md text-xs text-muted-foreground hover:bg-muted hover:text-foreground',
          editor ? 'h-7 px-1' : 'border border-border px-1 py-1.5',
        )}
      >
        <MessageSquarePlus className="size-3.5 shrink-0" />
        <span className={editor ? 'hidden sm:inline' : ''}>{t('feedback')}</span>
      </button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={t('feedbackTitle')}
        description={t('feedbackPrivacy')}
        maxWidth="max-w-md"
      >
        <div className="space-y-1">
          {(['bug', 'idea'] as const).map((kind) => {
            const Icon = kind === 'bug' ? Bug : Lightbulb;
            return (
              <a
                key={kind}
                data-testid={'feedback-' + kind}
                href={feedbackUrl(kind, version, editor)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-muted"
              >
                <Icon className="size-5 shrink-0" />
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{t(kind)}</span>
                  <span className="block text-xs text-muted-foreground">{t(kind + 'Hint')}</span>
                </span>
                <ArrowUpRight className="size-4" />
              </a>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>VanBlog {version}</span>
          <a href={issuesUrl} target="_blank" rel="noreferrer" className="hover:underline">
            {t('browseIssues')}
          </a>
        </div>
      </Modal>
    </>
  );
}
