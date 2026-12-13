import { ArrowUpRight, Check, Code2, Columns2, Copy, Eye, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

interface ThemeItem {
  themeId: string;
  name: string;
  version: string;
  author: string;
  description: string;
  category?: string;
  shell?: string;
  previewLight?: string;
  previewDark?: string;
  manifest?: {
    category?: string;
    layout?: {
      shell?: string;
      heroStyle?: string;
      cardStyle?: string;
      sidebarPosition?: string;
    };
    i18n?: Record<string, { name?: string; description?: string }>;
    tags?: string[];
  };
  customCss?: string;
}

export function ThemeMarketplacePage({ isEn }: { isEn: boolean }) {
  const hasPreview = import.meta.env.VITE_THEME_PREVIEWS === '1';
  const previewUrl = (id?: string) => {
    const params = new URLSearchParams();
    if (id) params.set('theme', id);
    if (isEn) params.set('lang', 'en');
    if (id ? modalView === 'dark' : previewDark) params.set('mode', 'dark');
    return '/theme-preview.html' + (params.size ? '?' + params.toString() : '');
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const [themes, setThemes] = useState<ThemeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [previewDark, setPreviewDark] = useState(false);
  const [selected, setSelected] = useState<ThemeItem | null>(null);
  const [modalView, setModalView] = useState<'split' | 'light' | 'dark' | 'css'>('split');
  const [splitPos, setSplitPos] = useState(50);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    fetch('/marketplace/themes.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        const list = Array.isArray(d?.themes) ? d.themes : [];
        setThemes(list);
        const initialId = searchParams.get('preview');
        if (initialId) {
          const found = list.find((t: ThemeItem) => t.themeId === initialId);
          if (found) setSelected(found);
        }
      })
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

  const getPreviewSrc = (t: ThemeItem, mode: 'light' | 'dark') =>
    `/assets/themes/${t.themeId}-${mode}.webp?v=2.2.0`;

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

  const openModal = (th: ThemeItem) => {
    setSelected(th);
    setSearchParams({ preview: th.themeId }, { replace: true });
    setModalView('split');
    setSplitPos(50);
  };

  const closeModal = () => {
    setSelected(null);
    if (searchParams.has('preview')) {
      searchParams.delete('preview');
      setSearchParams(searchParams, { replace: true });
    }
  };

  useEffect(() => {
    if (!selected) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [selected, searchParams]);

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
      data-testid="official-theme-marketplace"
      className="mx-auto max-w-[1280px] px-4 sm:px-8 py-12 space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
            {isEn ? 'VANBLOG THEME GALLERY' : 'VANBLOG 官方主题市场'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">
            {isEn ? `${themes.length} Themes` : `${themes.length} 套原创多语言主题`}
          </h1>
          <p className="text-[14px] text-muted-foreground max-w-[64ch]">
            {isEn
              ? 'Compare light and dark previews. You can switch themes in the admin or export a .vbtheme.json file to use on another blog.'
              : '点开任一主题，对比亮色和暗色。到后台「主题管理」切换外观，或导出 .vbtheme.json 文件带到另一个站点。'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          {hasPreview && (
            <a href={previewUrl()} target="_blank" rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1 bg-foreground px-3 text-xs text-background hover:opacity-90">
              {isEn ? 'Compare layouts' : '并排对比主题'}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          <div
            data-testid="theme-preview-mode-toggle"
            className="inline-flex border border-border bg-card p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setPreviewDark(false)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 transition cursor-pointer ${
                !previewDark
                  ? 'bg-foreground text-background font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>{isEn ? 'Light' : '亮色'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewDark(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 transition cursor-pointer ${
                previewDark
                  ? 'bg-foreground text-background font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>{isEn ? 'Dark' : '暗色'}</span>
            </button>
          </div>
          <a
            href="/marketplace/themes.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 border border-border bg-card px-3 font-mono text-[11px] text-muted-foreground hover:text-foreground transition"
          >
            <span>themes.json</span>
            <ArrowUpRight className="h-3 w-3" />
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
            placeholder={isEn ? 'Filter themes...' : '搜索主题名称或 ID…'}
            className="w-full border border-border bg-card pl-8 pr-3 py-1.5 text-xs outline-none focus:border-foreground"
          />
        </div>
      </div>

      {/* Real-Render Gallery Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-muted-foreground font-mono">
          Loading themes.json…
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((th) => {
            const loc = getLocalized(th);
            const isFlagship = th.themeId === 'vanblog-v2';
            const shell = th.shell || th.manifest?.layout?.shell || 'classic';
            const mode = previewDark ? 'dark' : 'light';

            return (
              <div
                key={th.themeId}
                data-theme-card={th.themeId}
                className="group border border-border bg-card flex flex-col transition hover:border-foreground/40"
              >
                {/* Real Storefront Screenshot inside Browser Chrome */}
                <button
                  type="button"
                  onClick={() => openModal(th)}
                  className="text-left block w-full cursor-pointer"
                >
                  <div className="flex items-center justify-between border-b border-border px-3 py-1.5 bg-muted/50 text-[11px] font-mono text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full border border-border" />
                      <span className="h-2 w-2 rounded-full border border-border" />
                      <span className="h-2 w-2 rounded-full border border-border" />
                    </div>
                    <span className="truncate">{th.themeId}</span>
                    <span className="uppercase text-[10px] text-accent">shell:{shell}</span>
                  </div>
                  <div className="relative overflow-hidden bg-muted">
                    <img
                      src={getPreviewSrc(th, mode)}
                      alt={`${loc.name} (${mode})`}
                      loading="lazy"
                      className="w-full aspect-[16/10] object-cover object-top block transition duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1.5 bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background">
                        <Eye className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Split Light / Dark Preview' : '大图与明暗对比'}</span>
                      </span>
                    </div>
                  </div>
                </button>

                {/* Metadata */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4 border-t border-border">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-semibold tracking-tight flex items-center gap-2">
                        <span>{loc.name}</span>
                        {isFlagship && (
                          <span className="border border-accent/40 bg-accent/10 px-1.5 py-0.5 font-mono text-[10px] text-accent">
                            {isEn ? 'Default' : '新站默认'}
                          </span>
                        )}
                      </h3>
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {shell} · v{th.version}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-muted-foreground leading-relaxed line-clamp-2">
                      {loc.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 justify-between pt-3 border-t border-border text-xs">
                    <span className="text-muted-foreground font-mono text-[11px]">
                      by <strong className="text-foreground font-semibold">{th.author}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(th.themeId, th.themeId)}
                        className="inline-flex items-center gap-1 border border-border px-2 py-1 font-mono text-[11px] hover:bg-muted transition cursor-pointer"
                      >
                        {copiedId === th.themeId ? (
                          <Check className="h-3 w-3 text-accent" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>ID</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(th)}
                        className="bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background hover:opacity-90 transition cursor-pointer"
                      >
                        {isEn ? 'Preview' : '实时对比'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-Width Interactive Real-Render Preview Modal with Draggable Light/Dark Split Comparator */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
          onClick={closeModal}
        >
          <div
            data-testid="theme-preview-modal"
            role="dialog"
            aria-label={getLocalized(selected).name}
            className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto overscroll-contain border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-border p-3 sm:px-5 sm:py-4">
              <div className="pr-10 sm:pr-0">
                <div className="hidden sm:flex flex-wrap items-center gap-2 font-mono text-[11px] text-accent">
                  <span>{selected.themeId}</span>
                  <span>·</span>
                  <span>shell:{selected.shell || selected.manifest?.layout?.shell || 'classic'}</span>
                  <span>·</span>
                  <span>v{selected.version}</span>
                  <span>·</span>
                  <span>by {selected.author}</span>
                </div>
                <h2 className="text-base sm:text-lg font-semibold tracking-tight mt-0.5">
                  {getLocalized(selected).name}
                </h2>
              </div>

              <div className="flex w-full sm:w-auto items-center gap-2">
                <div className="flex w-full border border-border bg-muted/40 p-0.5 text-xs">
                  {[
                    { id: 'split' as const, label: isEn ? 'Compare' : '明暗对比', icon: Columns2 },
                    { id: 'light' as const, label: isEn ? 'Light' : '亮色', icon: Sun },
                    { id: 'dark' as const, label: isEn ? 'Dark' : '暗色', icon: Moon },
                    { id: 'css' as const, label: 'CSS', icon: Code2 },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setModalView(id)}
                      aria-pressed={modalView === id}
                      className={`inline-flex flex-1 items-center justify-center whitespace-nowrap gap-1 px-1 py-2 sm:px-2.5 sm:py-1 transition cursor-pointer ${
                        modalView === id
                          ? 'bg-foreground text-background font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="hidden sm:inline h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close"
                  className="absolute right-2 top-2 sm:static p-2 sm:p-1.5 border border-border text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Preview Canvas */}
            <div className="p-3 sm:p-5 space-y-4">
              {modalView === 'split' && (
                <div className="space-y-2.5">
                  <div className="relative overflow-hidden border border-border bg-muted select-none aspect-[16/10]">
                    {/* Base layer: Dark Mode */}
                    <img
                      src={getPreviewSrc(selected, 'dark')}
                      alt={`${selected.themeId} dark`}
                      className="absolute inset-0 w-full h-full object-cover object-top"
                    />
                    {/* Clipped top layer: Light Mode */}
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                    >
                      <img
                        src={getPreviewSrc(selected, 'light')}
                        alt={`${selected.themeId} light`}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    {/* Vertical Hairline Divider */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-accent"
                      style={{ left: `${splitPos}%` }}
                    >
                      <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-7 w-7 rounded-full bg-accent text-white flex items-center justify-center text-[10px] font-mono shadow">
                        ↔
                      </div>
                    </div>
                    <span className="pointer-events-none absolute left-3 bottom-3 bg-card/90 border border-border px-2 py-0.5 font-mono text-[10px] text-foreground">
                      LIGHT
                    </span>
                    <span className="pointer-events-none absolute right-3 bottom-3 bg-black/80 border border-white/15 px-2 py-0.5 font-mono text-[10px] text-white">
                      DARK
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={splitPos}
                      aria-label="Compare Light and Dark mode"
                      onChange={(e) => setSplitPos(Number(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                    />
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground flex items-center justify-between">
                    <span>{isEn ? 'Drag horizontally to compare Light vs Dark renders' : '左右拖动滑块实时对比真实亮/暗渲染效果'}</span>
                    <span className="tabular-nums">{splitPos}% / {100 - splitPos}%</span>
                  </div>
                </div>
              )}

              {modalView === 'light' && (
                <div className="border border-border overflow-hidden">
                  <img
                    src={getPreviewSrc(selected, 'light')}
                    alt={`${selected.themeId} light`}
                    className="w-full aspect-[16/10] object-cover object-top block"
                  />
                </div>
              )}

              {modalView === 'dark' && (
                <div className="border border-border overflow-hidden">
                  <img
                    src={getPreviewSrc(selected, 'dark')}
                    alt={`${selected.themeId} dark`}
                    className="w-full aspect-[16/10] object-cover object-top block"
                  />
                </div>
              )}

              {modalView === 'css' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-muted-foreground">
                      {selected.themeId}.css
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(`css-${selected.themeId}`, selected.customCss || '')}
                      className="inline-flex items-center gap-1 border border-border px-2.5 py-1 font-mono text-[11px] hover:bg-muted cursor-pointer"
                    >
                      {copiedId === `css-${selected.themeId}` ? (
                        <Check className="h-3 w-3 text-accent" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{isEn ? 'Copy CSS' : '复制 CSS'}</span>
                    </button>
                  </div>
                  <pre className="max-h-96 overflow-auto bg-[#111113] text-[#e6e6e3] p-4 text-xs font-mono leading-relaxed border border-border">
                    {selected.customCss || '/* Built-in default VanBlog stylesheet */'}
                  </pre>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border text-xs">
                <p className="text-muted-foreground max-w-2xl">
                  {isEn
                    ? 'Activate in one click from VanBlog Admin → Themes, or invoke WebMCP switch_theme.'
                    : '在 VanBlog 后台「主题管理」一键启用，或让 AI 通过 WebMCP 工具 switch_theme 切换。'}
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(`id-${selected.themeId}`, selected.themeId)}
                    className="inline-flex items-center gap-1 border border-border px-3 py-1.5 font-mono text-[11px] hover:bg-muted cursor-pointer"
                  >
                    {copiedId === `id-${selected.themeId}` ? (
                      <Check className="h-3 w-3 text-accent" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{selected.themeId}</span>
                  </button>
                  <a
                    href={hasPreview ? previewUrl(selected.themeId) : getPreviewSrc(selected, modalView === 'dark' ? 'dark' : 'light')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 bg-foreground px-3.5 py-1.5 text-[11px] font-semibold text-background hover:opacity-90"
                  >
                    <span>{hasPreview ? (isEn ? 'Full preview' : '全屏预览') : (isEn ? 'View image' : '查看大图')}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
