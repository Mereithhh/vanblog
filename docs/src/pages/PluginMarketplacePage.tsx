import { ArrowUpRight, Check, Copy, Search, Sliders, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { findDocByPath, slugifyHeading } from '@/lib/docsRegistry';
import { renderDocMarkdown } from '@/lib/markdown';

interface PluginItem {
  pluginId: string;
  name: string;
  version: string;
  author: string;
  description: string;
  defaultEnabled?: boolean;
  category?: string;
  manifest?: {
    category?: string;
    hooks?: string[];
    slots?: string[];
    i18n?: Record<string, { name?: string; description?: string }>;
  };
  config?: Record<string, any>;
}

export function PluginMarketplacePage({ isEn }: { isEn: boolean }) {
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const details = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<PluginItem | null>(null);
  const [copiedId, setCopiedId] = useState('');
  const { hash } = useLocation();
  const guide = useMemo(() => {
    // The cards replace the catalog table. Keep the instructions below it in sync with the guide.
    const body = findDocByPath(isEn ? '/en/marketplace/plugins' : '/marketplace/plugins')?.body || '';
    const start = body.search(/^## /m);
    return renderDocMarkdown(start === -1 ? '' : body.slice(start));
  }, [isEn]);

  useEffect(() => {
    // Wait for the cards above the guide before positioning an incoming link.
    if (loading || !hash) return;
    const heading = guide.headings.find(({ id }) => hash === '#' + id || hash === '#' + encodeURIComponent(id));
    if (heading) document.getElementById(heading.id)?.scrollIntoView();
  }, [guide, hash, loading]);

  useEffect(() => {
    const dialog = details.current;
    if (!dialog || !selected) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.documentElement.style.overflow = previous;
    };
  }, [selected]);

  useEffect(() => {
    fetch('/marketplace/plugins.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setPlugins(Array.isArray(d?.plugins) ? d.plugins : []))
      .catch(() => setPlugins([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['all']);
    plugins.forEach((p) => set.add(p.manifest?.category || p.category || 'ops'));
    return Array.from(set);
  }, [plugins]);

  const getLocalized = (p: PluginItem) => {
    const loc = isEn ? p.manifest?.i18n?.en : undefined;
    return {
      name: loc?.name || p.name,
      description: loc?.description || p.description,
    };
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plugins.filter((p) => {
      const cat = p.manifest?.category || p.category || 'ops';
      if (category !== 'all' && cat !== category) return false;
      if (!q) return true;
      const loc = getLocalized(p);
      return (
        p.pluginId.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q)
      );
    });
  }, [plugins, query, category, isEn]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div
      data-testid="official-plugin-marketplace"
      className="mx-auto studio-market max-w-[1200px] px-5 sm:px-6 py-10 lg:py-14 space-y-7"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2.5">
          <div className="font-semibold text-[13px] text-accent">
            {isEn ? 'VanBlog plugins' : 'VanBlog 插件市场'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
            {isEn ? `${plugins.length} built-in plugins` : `${plugins.length} 款内置插件`}
          </h1>
          <p className="text-[14px] text-muted-foreground max-w-[64ch]">
            {isEn
              ? 'Show reading progress, post a site notice or schedule backups. Choose the features you need in Plugins on your dashboard.'
              : '想让读者看到阅读进度、在首页放条公告，或每天自动备份？到后台「插件管理」开启需要的功能。'}
          </p>
        </div>

        <a
          href="/marketplace/plugins.json"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 rounded-xl items-center gap-1 border border-border bg-card px-3 font-mono text-[11px] text-muted-foreground hover:text-foreground transition shrink-0"
        >
          <span>plugins.json</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3.5 py-2.5 text-sm transition cursor-pointer ${
                category === cat
                  ? 'bg-accent/10 text-accent font-semibold'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat === 'all' ? (isEn ? 'ALL' : '全部') : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Filter plugins...' : '搜索插件名称或 ID…'}
            className="w-full rounded-xl border border-border bg-card pl-9 pr-3 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground font-mono">
          Loading plugins.json…
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((pl, idx) => {
            const loc = getLocalized(pl);
            const hooks = pl.manifest?.hooks || [];
            const slots = pl.manifest?.slots || [];

            return (
              <div
                key={pl.pluginId}
                data-plugin-card={pl.pluginId}
                className="rounded-2xl min-w-0 border border-border bg-card p-5 flex flex-col justify-between gap-5 hover:bg-muted/30 transition"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <span className="tabular-nums text-accent">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{pl.pluginId}</span>
                      </div>
                      <h3 className="text-base font-semibold tracking-tight mt-1">{loc.name}</h3>
                    </div>
                    <span
                      className={`border rounded-lg px-2 py-1 text-[11px] shrink-0 ${
                        pl.defaultEnabled
                          ? 'border-accent/40 bg-accent/10 text-accent'
                          : 'border-border bg-muted text-muted-foreground'
                      }`}
                    >
                      {pl.defaultEnabled
                        ? isEn
                          ? 'DEFAULT ON'
                          : '默认开启'
                        : isEn
                          ? 'OPTIONAL'
                          : '按需开启'}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">{loc.description}</p>
                  {pl.pluginId === 'vanblog-webhook-notifier' && (
                    <a
                      href={'#' + slugifyHeading(loc.name)}
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      {isEn ? 'Set up and test alerts' : '配置和测试群机器人'}
                    </a>
                  )}

                  {(hooks.length > 0 || slots.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {hooks.map((h) => (
                        <span
                          key={h}
                          className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          hook:{h}
                        </span>
                      ))}
                      {slots.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                        >
                          slot:{s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 items-center justify-between pt-3 border-t border-border text-xs">
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {pl.author} · v{pl.version}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(pl.pluginId, pl.pluginId)}
                      className="inline-flex rounded-xl min-h-9 items-center gap-1.5 border border-border px-3 py-1 text-xs hover:bg-muted cursor-pointer"
                    >
                      {copiedId === pl.pluginId ? (
                        <Check className="h-3 w-3 text-accent" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>ID</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelected(pl)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#2e60e3] px-3 min-h-9 py-1 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                    >
                      <Sliders className="h-3 w-3" />
                      <span>{isEn ? 'Schema' : '配置结构'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {guide.html && (
        <article
          className="vb-doc-prose mx-auto max-w-3xl border-t border-border pt-6 [&_h2]:scroll-mt-24"
          dangerouslySetInnerHTML={{ __html: guide.html }}
        />
      )}

      {/* Detail Modal */}
      {selected && (
        <dialog ref={details} onCancel={() => setSelected(null)} aria-label={getLocalized(selected).name}
          onClick={event => { if (event.target === event.currentTarget) setSelected(null); }}
          className="m-auto w-[calc(100%-2rem)] max-w-xl max-h-[85dvh] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-accent">
                  {selected.pluginId} · v{selected.version}
                </div>
                <h2 className="text-lg font-semibold mt-0.5">{getLocalized(selected).name}</h2>
                <p className="text-sm text-muted-foreground mt-1">{getLocalized(selected).description}</p>
              </div>
              <button
                type="button"
                aria-label={isEn ? 'Close' : '关闭'}
                onClick={() => setSelected(null)}
                className="p-3 rounded-xl border border-border text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="font-mono text-[11px] text-muted-foreground uppercase mb-1.5">
                {isEn ? 'Default Config Schema (JSON)' : '默认配置结构 (JSON)'}
              </div>
              <pre className="max-h-72 rounded-xl overflow-auto bg-[#111113] text-[#e6e6e3] p-4 text-xs font-mono leading-relaxed border border-border">
                {JSON.stringify(selected.config || {}, null, 2)}
              </pre>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
