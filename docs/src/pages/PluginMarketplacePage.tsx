import { ArrowUpRight, Check, Copy, Search, Sliders, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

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
  const [selected, setSelected] = useState<PluginItem | null>(null);
  const [copiedId, setCopiedId] = useState('');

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
      className="mx-auto max-w-[1280px] px-4 sm:px-8 py-12 space-y-8"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
            {isEn ? 'OFFICIAL PLUGIN REGISTRY' : 'VANBLOG 官方插件市场'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">
            {isEn ? `${plugins.length} Built-in Production Plugins` : `${plugins.length} 款开箱即用官方插件`}
          </h1>
          <p className="text-[14px] text-muted-foreground max-w-[64ch]">
            {isEn
              ? 'Sandboxed lifecycle hooks, storefront UI slots, reading enhancements, SEO structured data, webhooks, and scheduled backups — synced live via /marketplace/plugins.json.'
              : '覆盖阅读增强、图片灯箱、SEO/GEO、Webhook 通知与定时备份；全部提供可视化配置表单，并通过 /marketplace/plugins.json 与后台同步。'}
          </p>
        </div>

        <a
          href="/marketplace/plugins.json"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1 border border-border bg-card px-3 font-mono text-[11px] text-muted-foreground hover:text-foreground transition shrink-0"
        >
          <span>plugins.json</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-mono transition cursor-pointer ${
                category === cat
                  ? 'bg-foreground text-background font-semibold'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat === 'all' ? (isEn ? 'ALL' : '全部') : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Filter plugins...' : '搜索插件名称或 ID…'}
            className="w-full border border-border bg-card pl-8 pr-3 py-1.5 text-xs outline-none focus:border-foreground"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground font-mono">
          Loading plugins.json…
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-border">
          {filtered.map((pl, idx) => {
            const loc = getLocalized(pl);
            const hooks = pl.manifest?.hooks || [];
            const slots = pl.manifest?.slots || [];

            return (
              <div
                key={pl.pluginId}
                data-plugin-card={pl.pluginId}
                className="border-r border-b border-border bg-card p-5 flex flex-col justify-between gap-5 hover:bg-muted/30 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <span className="tabular-nums text-accent">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{pl.pluginId}</span>
                      </div>
                      <h3 className="text-[15px] font-semibold tracking-tight mt-1">{loc.name}</h3>
                    </div>
                    <span
                      className={`border px-1.5 py-0.5 font-mono text-[10px] shrink-0 ${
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

                  <p className="text-[13px] text-muted-foreground leading-relaxed">{loc.description}</p>

                  {(hooks.length > 0 || slots.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {hooks.map((h) => (
                        <span
                          key={h}
                          className="border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          hook:{h}
                        </span>
                      ))}
                      {slots.map((s) => (
                        <span
                          key={s}
                          className="border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                        >
                          slot:{s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {pl.author} · v{pl.version}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(pl.pluginId, pl.pluginId)}
                      className="inline-flex items-center gap-1 border border-border px-2 py-1 font-mono text-[11px] hover:bg-muted cursor-pointer"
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
                      className="inline-flex items-center gap-1 bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background hover:opacity-90 cursor-pointer"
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

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-xl max-h-[85dvh] overflow-y-auto overscroll-contain border border-border bg-card p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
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
                onClick={() => setSelected(null)}
                className="p-1.5 border border-border text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="font-mono text-[11px] text-muted-foreground uppercase mb-1.5">
                {isEn ? 'Default Config Schema (JSON)' : '默认配置结构 (JSON)'}
              </div>
              <pre className="max-h-72 overflow-auto bg-[#111113] text-[#e6e6e3] p-4 text-xs font-mono leading-relaxed border border-border">
                {JSON.stringify(selected.config || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
