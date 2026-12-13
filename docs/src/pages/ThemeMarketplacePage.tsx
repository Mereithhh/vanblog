import { Check, Copy, ExternalLink, Moon, Palette, Search, Sparkles, Sun, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface ThemeItem {
  themeId: string;
  name: string;
  version: string;
  author: string;
  description: string;
  category?: string;
  manifest?: {
    category?: string;
    i18n?: Record<string, { name?: string; description?: string }>;
    tags?: string[];
  };
  config?: {
    accentColor?: string;
    fontFamily?: string;
    centeredLayout?: boolean;
  };
  customCss?: string;
}

const THEME_PALETTES: Record<
  string,
  { lightBg: string; lightCard: string; lightText: string; darkBg: string; darkCard: string; accent: string; serif?: boolean; mono?: boolean }
> = {
  'vanblog-v2': {
    lightBg: '#fafafa',
    lightCard: '#ffffff',
    lightText: '#09090b',
    darkBg: '#09090b',
    darkCard: '#111113',
    accent: '#4f46e5',
  },
  default: {
    lightBg: '#f4f4f4',
    lightCard: '#ffffff',
    lightText: '#222222',
    darkBg: '#121212',
    darkCard: '#1b1b1b',
    accent: '#3b82f6',
  },
  'editorial-serif': {
    lightBg: '#faf7f2',
    lightCard: '#fffdf9',
    lightText: '#292524',
    darkBg: '#171412',
    darkCard: '#211d1a',
    accent: '#b45309',
    serif: true,
  },
  'minimal-mono': {
    lightBg: '#ffffff',
    lightCard: '#f8fafc',
    lightText: '#0f172a',
    darkBg: '#0a0a0a',
    darkCard: '#141414',
    accent: '#64748b',
    mono: true,
  },
  'aurora-glass': {
    lightBg: '#f0f5ff',
    lightCard: '#ffffffcc',
    lightText: '#0f172a',
    darkBg: '#0b1020',
    darkCard: '#131b31cc',
    accent: '#6366f1',
  },
  'swiss-brutalist': {
    lightBg: '#fffef5',
    lightCard: '#ffffff',
    lightText: '#000000',
    darkBg: '#0c0c0c',
    darkCard: '#171717',
    accent: '#ff3b30',
    mono: true,
  },
  'atelier-bento': {
    lightBg: '#f5f5f7',
    lightCard: '#ffffff',
    lightText: '#1d1d1f',
    darkBg: '#0d0d0f',
    darkCard: '#18181b',
    accent: '#0071e3',
  },
  'next-scholar': {
    lightBg: '#f7f8fa',
    lightCard: '#ffffff',
    lightText: '#1f2937',
    darkBg: '#111317',
    darkCard: '#191c22',
    accent: '#2563eb',
    serif: true,
  },
  'butterfly-prism': {
    lightBg: '#f4f7fb',
    lightCard: '#ffffff',
    lightText: '#1e293b',
    darkBg: '#0f172a',
    darkCard: '#1e293b',
    accent: '#06b6d4',
  },
  'fluid-horizon': {
    lightBg: '#f8fafc',
    lightCard: '#ffffff',
    lightText: '#1e293b',
    darkBg: '#111827',
    darkCard: '#1f2937',
    accent: '#0ea5e9',
  },
  'terminal-noir': {
    lightBg: '#f2f7f3',
    lightCard: '#ffffff',
    lightText: '#064e3b',
    darkBg: '#060a07',
    darkCard: '#0c140e',
    accent: '#10b981',
    mono: true,
  },
};

export function ThemeMarketplacePage({ isEn }: { isEn: boolean }) {
  const [themes, setThemes] = useState<ThemeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [previewDark, setPreviewDark] = useState(false);
  const [selected, setSelected] = useState<ThemeItem | null>(null);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    fetch('/marketplace/themes.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setThemes(Array.isArray(d?.themes) ? d.themes : []))
      .catch(() => setThemes([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['all']);
    themes.forEach((t) => set.add(t.manifest?.category || t.category || 'classic'));
    return Array.from(set);
  }, [themes]);

  const getLocalized = (t: ThemeItem) => {
    const loc = isEn ? t.manifest?.i18n?.en : undefined;
    return {
      name: loc?.name || t.name,
      description: loc?.description || t.description,
    };
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return themes.filter((t) => {
      const cat = t.manifest?.category || t.category || 'classic';
      if (category !== 'all' && cat !== category) return false;
      if (!q) return true;
      const loc = getLocalized(t);
      return (
        t.themeId.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q)
      );
    });
  }, [themes, query, category, isEn]);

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
    <div data-testid="official-theme-marketplace" className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-500">
            <Palette className="h-3.5 w-3.5" />
            <span>{isEn ? 'Official Theme Registry' : 'VanBlog 官方主题市场'}</span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {isEn ? `${themes.length} Handcrafted i18n Themes` : `${themes.length} 套一手原创多语言主题`}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground max-w-2xl">
            {isEn
              ? 'Built-in and synced via CORS JSON (/marketplace/themes.json). Switch live between Light and Dark previews below, or activate in one click from your VanBlog Admin Studio.'
              : '全套由 Mereith 原创维护，通过标准 CORS 注册表 /marketplace/themes.json 与后台实时同步；支持下方亮/暗实时卡片预览，后台一键热切换。'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="theme-preview-mode-toggle"
            onClick={() => setPreviewDark((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-muted transition cursor-pointer"
          >
            {previewDark ? <Sun className="h-3.5 w-3.5 text-amber-500" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
            <span>{previewDark ? (isEn ? 'Dark Previews' : '暗色预览中') : isEn ? 'Light Previews' : '亮色预览中'}</span>
          </button>
          <a
            href="/marketplace/themes.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs font-mono text-muted-foreground hover:text-foreground transition"
          >
            <span>themes.json</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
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
            placeholder={isEn ? 'Filter themes...' : '搜索主题名称或 ID…'}
            className="w-full rounded-lg border border-border bg-card pl-8 pr-3 py-1.5 text-xs outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground">Loading registry…</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((th) => {
            const loc = getLocalized(th);
            const pal = THEME_PALETTES[th.themeId] || THEME_PALETTES.default;
            const bg = previewDark ? pal.darkBg : pal.lightBg;
            const cardBg = previewDark ? pal.darkCard : pal.lightCard;
            const fg = previewDark ? '#f4f4f5' : pal.lightText;
            const isFlagship = th.themeId === 'vanblog-v2';

            return (
              <div
                key={th.themeId}
                data-theme-card={th.themeId}
                className="group rounded-2xl border border-border bg-card overflow-hidden flex flex-col transition hover:border-indigo-500/40 hover:shadow-md"
              >
                {/* Live Mini-Browser Visual Preview */}
                <div
                  className="p-4 border-b border-border transition-colors"
                  style={{
                    backgroundColor: bg,
                    color: fg,
                    fontFamily: pal.serif
                      ? 'Georgia, serif'
                      : pal.mono
                        ? 'ui-monospace, monospace'
                        : 'inherit',
                  }}
                >
                  <div className="flex items-center justify-between mb-3 opacity-80">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pal.accent }} />
                      <span className="text-[11px] font-semibold tracking-tight">{loc.name}</span>
                    </div>
                    <span className="text-[10px] font-mono opacity-60">{th.themeId}</span>
                  </div>
                  <div
                    className="rounded-xl p-3 space-y-2 border"
                    style={{
                      backgroundColor: cardBg,
                      borderColor: previewDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-8 rounded-full"
                        style={{ backgroundColor: pal.accent }}
                      />
                      <span className="h-1.5 w-16 rounded-full opacity-20 bg-current" />
                    </div>
                    <div className="text-xs font-bold leading-snug">
                      {isEn ? 'Building AI-Native Blogs with VanBlog' : '面向 AI 时代的轻量个人博客实践'}
                    </div>
                    <div className="space-y-1 opacity-45">
                      <div className="h-1.5 w-full rounded bg-current" />
                      <div className="h-1.5 w-4/5 rounded bg-current" />
                    </div>
                  </div>
                </div>

                {/* Metadata */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold tracking-tight flex items-center gap-1.5">
                        <span>{loc.name}</span>
                        {isFlagship && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            <Sparkles className="h-2.5 w-2.5" />
                            v2 Default
                          </span>
                        )}
                      </h3>
                      <span className="text-[11px] font-mono text-muted-foreground">v{th.version}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {loc.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                    <span className="text-muted-foreground">
                      by <strong className="text-foreground font-medium">{th.author}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(th.themeId, th.themeId)}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted transition cursor-pointer"
                      >
                        {copiedId === th.themeId ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>ID</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected(th)}
                        className="rounded-md bg-foreground px-2.5 py-1 text-[11px] font-medium text-background hover:opacity-90 transition cursor-pointer"
                      >
                        {isEn ? 'Inspect' : '查看详情'}
                      </button>
                    </div>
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
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-indigo-500">{selected.themeId} · v{selected.version}</div>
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

            <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs space-y-1">
              <div className="font-semibold">{isEn ? 'How to enable' : '启用方式'}</div>
              <div className="text-muted-foreground">
                {isEn
                  ? 'Open your VanBlog Admin → Themes → select this theme and click Activate (or ask your AI Agent via WebMCP switch_theme).'
                  : '在 VanBlog 后台「主题管理」中找到此主题并一键点击「启用」（或通过 WebMCP 工具 switch_theme 让 AI 一键切换）。'}
              </div>
            </div>

            {selected.customCss && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold">CSS Tokens & Styles</span>
                  <button
                    type="button"
                    onClick={() => copyText(`css-${selected.themeId}`, selected.customCss || '')}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted cursor-pointer"
                  >
                    {copiedId === `css-${selected.themeId}` ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{isEn ? 'Copy CSS' : '复制 CSS'}</span>
                  </button>
                </div>
                <pre className="max-h-72 overflow-auto rounded-xl bg-[#0d1117] text-[#e6edf3] p-4 text-xs font-mono leading-relaxed">
                  {selected.customCss}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
