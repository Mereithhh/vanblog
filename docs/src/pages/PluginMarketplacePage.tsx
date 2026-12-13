import { Check, Copy, ExternalLink, Plug, Search, Sliders, X } from 'lucide-react';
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
    <div data-testid="official-plugin-marketplace" className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-500">
            <Plug className="h-3.5 w-3.5" />
            <span>{isEn ? 'Official Plugin Registry' : 'VanBlog 官方插件市场'}</span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {isEn ? `${plugins.length} Built-in Production Plugins` : `${plugins.length} 款开箱即用官方插件`}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">
            {isEn
              ? 'Lifecycle hooks, storefront UI slots, SEO structured data, reading enhancements, webhooks, and scheduled backups — synced via /marketplace/plugins.json.'
              : '覆盖阅读增强、SEO/GEO、图床与灯箱、Webhook 通知、定时备份与代码增强，全部支持后台可视化配置表单，同步自 /marketplace/plugins.json。'}
          </p>
        </div>

        <a
          href="/marketplace/plugins.json"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-mono text-muted-foreground hover:text-foreground transition shrink-0"
        >
          <span>plugins.json</span>
          <ExternalLink className="h-3 w-3" />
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                category === cat
                  ? 'bg-foreground text-background'
                  : 'border border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat === 'all' ? (isEn ? 'All' : '全部') : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Filter plugins...' : '搜索插件名称或 ID…'}
            className="w-full rounded-lg border border-border bg-card pl-8 pr-3 py-1.5 text-xs outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading registry…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((pl) => {
            const loc = getLocalized(pl);
            const hooks = pl.manifest?.hooks || [];
            const slots = pl.manifest?.slots || [];

            return (
              <div
                key={pl.pluginId}
                data-plugin-card={pl.pluginId}
                className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4 transition hover:border-emerald-500/40 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono text-muted-foreground">{pl.pluginId}</div>
                      <h3 className="text-base font-semibold tracking-tight mt-0.5">{loc.name}</h3>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                        pl.defaultEnabled
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {pl.defaultEnabled
                        ? isEn
                          ? 'Default On'
                          : '默认开启'
                        : isEn
                          ? 'Optional'
                          : '按需开启'}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">{loc.description}</p>

                  {(hooks.length > 0 || slots.length > 0) && (
                    <div className="flex flex-wrap gap-1">
                      {hooks.map((h) => (
                        <span
                          key={h}
                          className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground"
                        >
                          hook:{h}
                        </span>
                      ))}
                      {slots.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-indigo-500/20 bg-indigo-500/8 px-1.5 py-0.5 text-[10px] font-mono text-indigo-600 dark:text-indigo-400"
                        >
                          slot:{s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                  <span className="text-muted-foreground">
                    by <strong className="text-foreground font-medium">{pl.author}</strong> · v{pl.version}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(pl.pluginId, pl.pluginId)}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted cursor-pointer"
                    >
                      {copiedId === pl.pluginId ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>ID</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelected(pl)}
                      className="inline-flex items-center gap-1 rounded-md bg-foreground px-2.5 py-1 text-[11px] font-medium text-background hover:opacity-90 cursor-pointer"
                    >
                      <Sliders className="h-3 w-3" />
                      <span>{isEn ? 'Config' : '配置项'}</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-emerald-500">
                  {selected.pluginId} · v{selected.version}
                </div>
                <h2 className="text-xl font-bold mt-0.5">{getLocalized(selected).name}</h2>
                <p className="text-sm text-muted-foreground mt-1">{getLocalized(selected).description}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold mb-1.5">
                {isEn ? 'Default Config Schema' : '默认配置结构 (JSON)'}
              </div>
              <pre className="max-h-72 overflow-auto rounded-xl bg-[#0d1117] text-[#e6edf3] p-4 text-xs font-mono leading-relaxed">
                {JSON.stringify(selected.config || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
