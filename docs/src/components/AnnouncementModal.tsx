import { ArrowUpRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'vanblog_v2_announcement_v2_dismissed';

export function AnnouncementModal({ isEn }: { isEn: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) {
        const timer = setTimeout(() => setOpen(true), 700);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={dismiss}
    >
      <div
        data-testid="v2-announcement-modal"
        className="w-full max-w-lg border border-border bg-card p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>Release 2.0.0 · 2026-12-13</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              {isEn ? 'VanBlog 2.0 is live — rebuilt by Mereith' : 'VanBlog 2.0 正式发布，恢复持续高频迭代'}
            </h2>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          {isEn
            ? 'Zero Ant Design Pro, zero VuePress 2. Ships with a new Vite 6 + React 19 Admin Studio, Dual-Mode AI Editor (CodeMirror 6 ↔ TipTap), native W3C WebMCP + Server MCP, full-stack GEO (/llms.txt, .md negotiation, SSR JSON-LD), and 11 official themes with live Light/Dark previews. Existing sites upgrade with zero breaking changes.'
            : '彻底移除 Ant Design Pro 与 VuePress 2：全新 Vite 6 + React 19 管理后台、源码/富文本双模式 AI 编辑器、浏览器 WebMCP + 服务端 MCP、全栈 GEO（/llms.txt、.md 协商与 JSON-LD），以及 11 套带真实明暗实拍预览的官方主题。已有老站升级 100% 保持原主题不变。'}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
          <Link
            to={isEn ? '/en/features/webmcp-geo' : '/features/webmcp-geo'}
            onClick={dismiss}
            className="border border-border px-3.5 py-2 text-xs text-foreground hover:bg-muted transition"
          >
            {isEn ? 'Read 2.0 Notes' : '查看 2.0 说明'}
          </Link>
          <a
            href="https://blog-demo.mereith.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismiss}
            className="inline-flex items-center gap-1 bg-foreground px-3.5 py-2 text-xs font-semibold text-background hover:opacity-90 transition"
          >
            <span>{isEn ? 'Open Demo (Studio 2.0)' : '体验 2.0 演示站'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
