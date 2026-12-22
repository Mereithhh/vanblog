import { ArrowUpRight, Check, Code2, Columns2, Copy, Eye, Moon, Search, Sun, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { hasThemePreview, previewLabel, themeImageUrl, themePreviewUrl } from '../lib/themePreview';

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

export function ThemeMarketplacePage({ isEn, dark }: { isEn: boolean; dark: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [themes, setThemes] = useState<ThemeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [modeOverride, setPreviewDark] = useState<boolean>();
  const previewDark = modeOverride ?? dark;
  const previewId = searchParams.get('preview');
  const selected = themes.find(theme => theme.themeId === previewId);
  const archived = ['default', 'nordic-calm', 'midnight-ocean', 'fluid-glass'].includes(previewId || '');
  const dialog = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [modalView, setModalView] = useState<'split' | 'light' | 'dark' | 'css'>('split');
  const [splitPos, setSplitPos] = useState(50);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setFailed(false);
    fetch('/marketplace/themes.json', { cache: 'no-store', signal })
      .then(r => {
        if (!r.ok) throw new Error('Theme registry unavailable');
        return r.json();
      })
      .then(data => {
        if (!Array.isArray(data?.themes)) throw new Error('Invalid theme registry');
        if (!signal.aborted) setThemes(data.themes);
      })
      .catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const categoryLabels: Record<string, string> = {
    all: '全部', classic: '经典', editorial: '杂志', minimal: '极简', modern: '现代',
    developer: '开发者', academic: '学术', motion: '动态',
  };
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

  const openModal = (th: ThemeItem) => {
    const next = new URLSearchParams(searchParams);
    next.set('preview', th.themeId);
    setSearchParams(next, { replace: true });
    setModalView('split');
    setSplitPos(50);
  };

  const closeModal = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('preview');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const node = dialog.current;
    if (!selected || !node) return;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [selected]);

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
      className="mx-auto studio-market max-w-[1200px] px-5 sm:px-6 py-10 lg:py-14 space-y-7"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2.5">
          <div className="font-semibold text-[13px] text-accent">
            {isEn ? 'VanBlog themes' : 'VanBlog 主题市场'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
            {isEn ? `${themes.length} Themes` : `${themes.length} 套博客主题`}
          </h1>
          <p className="text-[14px] text-muted-foreground max-w-[64ch]">
            {hasThemePreview && (isEn
              ? 'Drag a train, spin a record or pick a star to find a post. '
              : '拖动列车选站，转动唱片选曲，或点星星看文章摘要。')}
            {isEn
              ? 'Select an image to compare light and dark modes. Activate a theme in your dashboard.'
              : '点预览图对比明暗效果，在后台「主题管理」启用喜欢的主题。'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          {hasThemePreview && (
            <a href={themePreviewUrl(undefined, isEn, previewDark)} target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-10 rounded-xl items-center gap-1 rounded-xl bg-[#2e60e3] px-3 text-xs text-white hover:opacity-90">
              {isEn ? 'Compare layouts' : '并排对比主题'}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          <div
            data-testid="theme-preview-mode-toggle"
            className="inline-flex rounded-xl border border-border bg-card p-0.5 text-sm"
          >
            <button
              type="button"
              aria-pressed={!previewDark}
              onClick={() => setPreviewDark(false)}
              className={`inline-flex rounded-lg items-center gap-1.5 px-2.5 py-1.5 transition cursor-pointer ${
                !previewDark
                  ? 'bg-accent/10 text-accent font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>{isEn ? 'Light' : '亮色'}</span>
            </button>
            <button
              type="button"
              aria-pressed={previewDark}
              onClick={() => setPreviewDark(true)}
              className={`inline-flex rounded-lg items-center gap-1.5 px-2.5 py-1.5 transition cursor-pointer ${
                previewDark
                  ? 'bg-accent/10 text-accent font-semibold'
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
            className="inline-flex min-h-10 rounded-xl items-center gap-1 border border-border bg-card px-3 font-mono text-[11px] text-muted-foreground hover:text-foreground transition"
          >
            <span>themes.json</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>

      {archived && (
        <p className="text-sm text-muted-foreground">
          {isEn ? 'This theme is available on sites that already have it installed.' : '这套主题已下架，已安装的站点仍可继续使用。'}{' '}
          <a className="underline" href={`/assets/themes/${previewId}-${previewDark ? 'dark' : 'light'}.webp`}>
            {isEn ? 'View archived preview' : '查看原版截图'}
          </a>
        </p>
      )}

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
              {isEn ? cat.toUpperCase() : categoryLabels[cat] || cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <input
            aria-label={isEn ? 'Filter themes' : '搜索主题'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Filter themes...' : '搜索主题名称或 ID…'}
            className="w-full rounded-xl border border-border bg-card pl-9 pr-3 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Real-Render Gallery Grid */}
      {loading ? (
        <p role="status" className="py-16 text-center text-sm text-muted-foreground">
          {isEn ? 'Loading themes…' : '正在加载主题…'}
        </p>
      ) : failed ? (
        <p role="alert" className="py-16 text-center text-sm">
          {isEn ? 'Could not load themes.' : '主题加载失败。'}{' '}
          <button type="button" className="underline" onClick={() => setAttempt(n => n + 1)}>
            {isEn ? 'Retry' : '重试'}
          </button>
        </p>
      ) : !filtered.length ? (
        <p role="status" className="py-16 text-center text-sm">
          {isEn ? 'No matching themes.' : '没有匹配的主题。'}{' '}
          <button type="button" className="underline" onClick={() => { setQuery(''); setCategory('all'); }}>
            {isEn ? 'Clear filters' : '清除筛选'}
          </button>
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((th) => {
            const loc = getLocalized(th);
            const isFlagship = th.themeId === 'vanblog-v2';
            const shell = th.shell || th.manifest?.layout?.shell || 'classic';
            const mode = previewDark ? 'dark' : 'light';
            const interactive = hasThemePreview && (shell === 'motion' || shell === 'gallery');

            return (
              <div
                key={th.themeId}
                data-theme-card={th.themeId}
                className="group overflow-hidden rounded-2xl min-w-0 border border-border bg-card flex flex-col transition hover:border-foreground/40"
              >
                {/* Theme preview */}
                <button
                  type="button"
                  onClick={() => openModal(th)}
                  className="text-left block w-full cursor-pointer"
                >
                  <div className="relative overflow-hidden bg-muted">
                    <img
                      src={themeImageUrl(th.themeId, mode)}
                      alt={`${loc.name} (${mode})`}
                      loading="lazy"
                      className="w-full aspect-[16/10] object-cover object-top block transition duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1.5 rounded-xl bg-[#2e60e3] px-3 py-2 text-sm font-semibold text-white">
                        <Eye className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Split Light / Dark Preview' : '大图与明暗对比'}</span>
                      </span>
                    </div>
                  </div>
                </button>

                {/* Metadata */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4 border-t border-border">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{th.themeId} · {shell} · v{th.version}</span>
                      {isFlagship && (
                        <span className="rounded-md bg-accent/10 px-1.5 py-0.5 font-medium text-accent">
                          {isEn ? 'Default' : '新站默认'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold tracking-tight">
                      {isFlagship ? 'VanBlog Studio' : loc.name}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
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
                        aria-label={(isEn ? 'Copy theme ID ' : '复制主题 ID ') + th.themeId}
                        onClick={() => copyText(th.themeId, th.themeId)}
                        className="inline-flex rounded-xl min-h-9 items-center gap-1.5 border border-border px-3 py-1 text-xs hover:bg-muted transition cursor-pointer"
                      >
                        {copiedId === th.themeId ? (
                          <Check className="h-3 w-3 text-accent" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>ID</span>
                      </button>
                      {interactive ? (
                        <a
                          href={themePreviewUrl(th.themeId, isEn, previewDark)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-[#2e60e3] px-3 min-h-9 py-1 font-semibold text-white hover:opacity-90 transition"
                        >
                          {previewLabel(shell, isEn)} <ArrowUpRight size={14} />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openModal(th)}
                          className="rounded-xl bg-[#2e60e3] px-3 min-h-9 py-1 font-semibold text-white hover:opacity-90 transition cursor-pointer"
                        >
                          {isEn ? 'Compare' : '明暗对比'}
                        </button>
                      )}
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
        <dialog
          ref={dialog}
          data-testid="theme-preview-modal"
          aria-label={getLocalized(selected).name}
          className="m-auto w-[calc(100%_-_2rem)] max-w-5xl max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-[2px]"
          onCancel={event => { event.preventDefault(); closeModal(); }}
          onClick={event => { if (event.target === event.currentTarget) closeModal(); }}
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
              <div className="flex w-full rounded-lg overflow-hidden border border-border bg-muted/40 p-0.5 text-xs">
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
                        ? 'bg-accent/10 text-accent font-semibold'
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
                aria-label={isEn ? 'Close' : '关闭'}
                className="absolute right-2 top-2 sm:static p-2 sm:p-1.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Preview Canvas */}
          <div className="p-3 sm:p-5 space-y-4">
            {modalView === 'split' && (
              <div className="space-y-2.5">
                <div className="relative overflow-hidden border border-border bg-muted select-none aspect-[16/10] focus-within:ring-2 focus-within:ring-accent">
                  {/* Base layer: Dark Mode */}
                  <img
                    src={themeImageUrl(selected.themeId, 'dark')}
                    alt={`${selected.themeId} dark`}
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />
                  {/* Clipped top layer: Light Mode */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  >
                    <img
                      src={themeImageUrl(selected.themeId, 'light')}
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
                    {isEn ? 'LIGHT' : '亮色'}
                  </span>
                  <span className="pointer-events-none absolute right-3 bottom-3 bg-black/80 border border-white/15 px-2 py-0.5 font-mono text-[10px] text-white">
                    {isEn ? 'DARK' : '暗色'}
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={splitPos}
                    aria-label={isEn ? 'Compare light and dark modes' : '调整亮色与暗色的比例'}
                    onChange={(e) => setSplitPos(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                  />
                </div>
                <div className="text-[11px] font-mono text-muted-foreground flex items-center justify-between">
                  <span>{isEn ? 'Drag horizontally to compare Light vs Dark renders' : '左右拖动滑块对比明暗效果'}</span>
                  <span className="tabular-nums">{splitPos}% / {100 - splitPos}%</span>
                </div>
              </div>
            )}

            {modalView === 'light' && (
              <div className="rounded-xl border border-border overflow-hidden">
                <img
                  src={themeImageUrl(selected.themeId, 'light')}
                  alt={`${selected.themeId} light`}
                  className="w-full aspect-[16/10] object-cover object-top block"
                />
              </div>
            )}

            {modalView === 'dark' && (
              <div className="rounded-xl border border-border overflow-hidden">
                <img
                  src={themeImageUrl(selected.themeId, 'dark')}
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
                  ? 'In the dashboard, open Themes, find this design and choose Activate.'
                  : '在后台打开「主题管理」，找到这套主题，点「启用」。'}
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
                  href={hasThemePreview ? themePreviewUrl(selected.themeId, isEn, modalView === 'dark') : themeImageUrl(selected.themeId, modalView === 'dark' ? 'dark' : 'light')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#2e60e3] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                >
                  <span>{previewLabel(selected.shell, isEn)}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
