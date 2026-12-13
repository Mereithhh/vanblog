import { Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'vanblog_v2_announcement_dismissed';

export function AnnouncementModal({ isEn }: { isEn: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) {
        const timer = setTimeout(() => setOpen(true), 600);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore
    }
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={dismiss}
    >
      <div
        data-testid="v2-announcement-modal"
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                VanBlog v2.0.0 Released
              </div>
              <h2 className="text-lg font-bold tracking-tight">
                {isEn ? 'Rebuilt for the AI Era — by Mereith' : '面向 AI 时代全面重塑 · 恢复高频更新！'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          {isEn
            ? 'VanBlog v2.0 completely removes Ant Design Pro & VuePress 2, delivering a modern Vite + React 19 Admin Studio, an AI-Native Dual-Mode Editor (CodeMirror 6 ↔ TipTap), native W3C WebMCP + Server MCP, full-stack GEO (/llms.txt, .md negotiation, SSR JSON-LD), 11 official i18n themes, and 12 built-in plugins — with 0 breaking changes for existing sites.'
            : 'VanBlog v2.0 彻底告别 Ant Design Pro 与 VuePress 2：带来全新 Vite + React 19 现代工作台、AI-Native 双模式编辑器（源码 ↔ 富文本无损切换）、原生浏览器 WebMCP + 服务端 MCP Server、全栈 SEO & GEO（/llms.txt / .md / JSON-LD）、11 套官方多语言主题与 12 款内置插件——老站升级零破坏！'}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <Link
            to={isEn ? '/en/features/webmcp-geo' : '/features/webmcp-geo'}
            onClick={dismiss}
            className="rounded-lg border border-border px-3.5 py-2 text-xs font-medium hover:bg-muted transition"
          >
            {isEn ? 'Read v2.0 Highlights' : '查看 v2.0 亮点'}
          </Link>
          <a
            href="https://blog-demo.mereith.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismiss}
            className="rounded-lg bg-foreground px-3.5 py-2 text-xs font-medium text-background hover:opacity-90 transition"
          >
            {isEn ? 'Try Live Demo →' : '立即体验演示站 →'}
          </a>
        </div>
      </div>
    </div>
  );
}
