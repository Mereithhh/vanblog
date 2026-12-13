import Link from "next/link";
import { AuthorCardProps } from "../AuthorCard";
import { Article } from "../../types/article";
import { getArticlePath } from "../../utils/getArticlePath";
import { LayoutProps, ThemeLayoutBlueprint } from "../../utils/getLayoutProps";
import { useLocale } from "../../utils/localeContext";

function stripExcerpt(md: string, maxLen = 140): string {
  const beforeMore = String(md || "").split(/<!--\s*more\s*-->/i)[0] || "";
  const plain = beforeMore
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/[*_~>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trim()}…` : plain;
}

function fmtDate(raw: string | Date): string {
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return "";
  }
}

const CARD_PALETTES = [
  "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
  "linear-gradient(135deg, #1e3a8a 0%, #0369a1 100%)",
  "linear-gradient(135deg, #312e81 0%, #4338ca 100%)",
  "linear-gradient(135deg, #14532d 0%, #0f766e 100%)",
  "linear-gradient(135deg, #4c1d95 0%, #6d28d9 100%)",
];

export function HeadlessCmsLanding(props: { option: LayoutProps }) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  return (
    <div
      data-testid="headless-cms-landing"
      className="max-w-2xl mx-auto my-12 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm space-y-5"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono text-emerald-700 dark:text-emerald-300">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span>VANBLOG HEADLESS CMS MODE</span>
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
        {props.option.siteName}
      </h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        {isEn
          ? "This VanBlog instance is running in Headless CMS Mode, serving structured Markdown, JSON APIs, Webhooks, and MCP Server endpoints for external frontends (Hexo, Astro, Next.js)."
          : "当前 VanBlog 实例运行在「纯 Headless CMS 模式」，面向外部前端（Hexo / Astro / Next.js）提供标准 JSON 内容导出 API、Webhook 触发与 MCP Server 能力。"}
      </p>
      <div className="flex flex-wrap gap-2.5 pt-2">
        <a
          href="/admin"
          className="rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-xs font-semibold hover:opacity-90 transition"
        >
          {isEn ? "Open Admin Studio →" : "进入管理后台 →"}
        </a>
        {props.option.externalFrontendUrl && (
          <a
            href={props.option.externalFrontendUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            {isEn ? "Visit External Frontend ↗" : "访问外部前台站点 ↗"}
          </a>
        )}
        <a
          href="/api/public/cms/export"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
        >
          /api/public/cms/export
        </a>
        <a
          href="/llms.txt"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
        >
          /llms.txt
        </a>
      </div>
    </div>
  );
}

export interface ThemedHomeProps {
  layoutProps: LayoutProps;
  authorCardProps: AuthorCardProps;
  articles: Article[];
  currPage: number;
  pageNav: React.ReactNode;
}

export function ThemedHomeView(props: ThemedHomeProps) {
  const { layoutProps, authorCardProps, articles, currPage, pageNav } = props;
  const { locale } = useLocale();
  const isEn = locale === "en";
  const bp: ThemeLayoutBlueprint = layoutProps.activeThemeLayout || { shell: "classic" };
  const shell = bp.shell || "classic";
  const readMoreLabel = isEn ? "Read article" : "阅读全文";
  const categories = layoutProps.categories || [];

  // 1. STUDIO 2.0 SHELL (vanblog-v2, nordic-calm): Editorial Masthead + Asymmetric Featured Lead + 2-Col Grid
  if (shell === "studio") {
    const lead = currPage === 1 && articles.length > 0 ? articles[0] : null;
    const rest = lead ? articles.slice(1) : articles;

    return (
      <div
        data-theme-shell="studio"
        className="max-w-5xl mx-auto px-2 sm:px-4 py-4 space-y-8"
      >
        {/* Editorial Masthead */}
        <section className="border-b border-zinc-200 dark:border-zinc-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
              <span>{authorCardProps.author}</span>
              <span>·</span>
              <span>
                {authorCardProps.postNum} {isEn ? "posts" : "篇文章"}
              </span>
              <span>·</span>
              <span>
                {authorCardProps.catelogNum} {isEn ? "categories" : "个分类"}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {layoutProps.siteName}
            </h1>
            {layoutProps.siteDesc && (
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {layoutProps.siteDesc}
              </p>
            )}
          </div>
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat}
                  href={`/category/${encodeURIComponent(cat)}`}
                  className="rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1 text-xs text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 transition"
                >
                  {cat}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Lead Story */}
        {lead && (
          <article className="post-card overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 grid grid-cols-1 md:grid-cols-12 transition">
            <div
              className="md:col-span-5 min-h-[210px] p-6 flex flex-col justify-between text-white relative"
              style={{
                background: lead.cover
                  ? `center/cover url(${lead.cover})`
                  : "linear-gradient(135deg, #18181b 0%, #27272a 55%, #3f3f46 100%)",
              }}
            >
              <span className="inline-flex w-fit rounded-full bg-black/50 backdrop-blur px-2.5 py-0.5 text-[11px] font-mono">
                {lead.top ? (isEn ? "PINNED" : "置顶精选") : isEn ? "LATEST" : "最新推荐"}
              </span>
              {!lead.cover && (
                <div className="text-5xl font-bold tracking-tighter opacity-15 select-none">
                  {String(lead.category || "01").slice(0, 6)}
                </div>
              )}
              <div className="text-xs font-mono opacity-85 bg-black/35 backdrop-blur px-2 py-0.5 rounded w-fit">
                {fmtDate(lead.createdAt)} · {lead.category}
              </div>
            </div>
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <Link href={`/post/${getArticlePath(lead)}`}>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 hover:opacity-75 transition">
                    {lead.title}
                  </h2>
                </Link>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {lead.private
                    ? isEn
                      ? "Encrypted article — password required."
                      : "此文章已加密，点击输入密码解锁阅读。"
                    : stripExcerpt(lead.content, 190)}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex flex-wrap gap-1.5">
                  {(lead.tags || []).slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/post/${getArticlePath(lead)}`}
                  className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:underline"
                >
                  {readMoreLabel} →
                </Link>
              </div>
            </div>
          </article>
        )}

        {/* 2-Column Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {rest.map((art) => (
            <article
              key={art.id}
              className="post-card rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 flex flex-col justify-between gap-4 transition"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  <span>{art.category}</span>
                  <span>{fmtDate(art.createdAt)}</span>
                </div>
                <Link href={`/post/${getArticlePath(art)}`}>
                  <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100 hover:opacity-75 transition">
                    {art.title}
                  </h2>
                </Link>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                  {art.private
                    ? isEn
                      ? "Encrypted post."
                      : "加密文章，点击输入密码阅读。"
                    : stripExcerpt(art.content, 130)}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                <div className="flex flex-wrap gap-1.5 text-zinc-500 font-mono text-[11px]">
                  {(art.tags || []).slice(0, 3).map((t) => (
                    <span key={t}>#{t}</span>
                  ))}
                </div>
                <Link
                  href={`/post/${getArticlePath(art)}`}
                  className="font-medium text-zinc-900 dark:text-zinc-100 hover:underline shrink-0"
                >
                  {readMoreLabel} →
                </Link>
              </div>
            </article>
          ))}
        </div>

        {pageNav}
      </div>
    );
  }

  // 2. FLUID / BUTTERFLY SHELL (fluid-glass, midnight-ocean): Full-Bleed Atmospheric Hero Banner + Alternating 2-Col Magazine Cards
  if (shell === "fluid") {
    const heroBg =
      bp.heroGradient ||
      "linear-gradient(135deg, #0f172a 0%, #1e3a8a 48%, #0284c7 100%)";

    return (
      <div data-theme-shell="fluid" className="w-full -mt-4 space-y-6">
        {/* Full-Bleed Visual Hero Banner */}
        <section
          className="relative w-full min-h-[340px] sm:min-h-[400px] flex flex-col items-center justify-center text-center text-white px-6 pb-16 pt-12 rounded-2xl overflow-hidden shadow-lg"
          style={{ background: heroBg }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur px-3.5 py-1 text-xs font-mono">
              <span>{authorCardProps.author}</span>
              <span>·</span>
              <span>
                {authorCardProps.postNum} {isEn ? "Articles" : "篇原创"}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight drop-shadow-sm">
              {layoutProps.siteName}
            </h1>
            {layoutProps.siteDesc && (
              <p className="text-sm sm:text-lg text-white/85 leading-relaxed">
                {layoutProps.siteDesc}
              </p>
            )}
          </div>
        </section>

        {/* Elevated Floating Container with Alternating Left/Right Magazine Cards */}
        <div className="relative z-10 -mt-14 max-w-5xl mx-auto px-2 sm:px-4 space-y-6">
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur p-4 sm:p-7 shadow-xl space-y-6">
            {articles.map((art, idx) => {
              const flip = idx % 2 === 1;
              return (
                <article
                  key={art.id}
                  className="post-card grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 transition hover:shadow-md"
                >
                  <div
                    className={`md:col-span-5 min-h-[190px] p-5 flex flex-col justify-between text-white ${
                      flip ? "md:order-2" : ""
                    }`}
                    style={{
                      background: art.cover
                        ? `center/cover url(${art.cover})`
                        : CARD_PALETTES[idx % CARD_PALETTES.length],
                    }}
                  >
                    <span className="inline-flex w-fit rounded-md bg-black/35 backdrop-blur px-2 py-0.5 text-[11px] font-mono">
                      {art.category}
                    </span>
                    <div className="text-3xl font-bold tracking-tight opacity-20 select-none">
                      {String(idx + 1).padStart(2, "0")}
                    </div>
                  </div>
                  <div
                    className={`md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-3 ${
                      flip ? "md:order-1" : ""
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                        {fmtDate(art.createdAt)}
                        {art.top ? ` · ${isEn ? "Pinned" : "置顶"}` : ""}
                      </div>
                      <Link href={`/post/${getArticlePath(art)}`}>
                        <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 hover:opacity-75 transition">
                          {art.title}
                        </h2>
                      </Link>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                        {art.private
                          ? isEn
                            ? "Password protected."
                            : "加密文章，点击解锁阅读。"
                          : stripExcerpt(art.content, 150)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 text-xs">
                      <div className="flex flex-wrap gap-1.5 text-zinc-500 font-mono text-[11px]">
                        {(art.tags || []).slice(0, 3).map((t) => (
                          <span key={t}>#{t}</span>
                        ))}
                      </div>
                      <Link
                        href={`/post/${getArticlePath(art)}`}
                        className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                      >
                        {readMoreLabel} →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
            {pageNav}
          </div>
        </div>
      </div>
    );
  }

  // 3. NEXT PISCES / LITERARY RAIL SHELL (next-scholar, editorial-serif): Fixed Left Dark Brand Rail + Centered Literary Stream
  if (shell === "next-rail") {
    const railBg = bp.railBg || "#18181b";
    return (
      <div
        data-theme-shell="next-rail"
        className="max-w-6xl mx-auto px-2 sm:px-4 py-4 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-7 items-start"
      >
        {/* Left Fixed Brand & Author Rail (Signature Hexo NexT Pisces) */}
        <aside className="lg:sticky lg:top-20 space-y-4">
          <div
            className="rounded-xl overflow-hidden shadow-sm text-white p-6 text-center space-y-2"
            style={{ backgroundColor: railBg }}
          >
            <div className="text-xl font-bold tracking-tight">{layoutProps.siteName}</div>
            {layoutProps.siteDesc && (
              <p className="text-xs text-white/75 leading-relaxed">{layoutProps.siteDesc}</p>
            )}
          </div>

          <div className="post-card rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 text-center space-y-4">
            {authorCardProps.logo && (
              <img
                src={authorCardProps.logo}
                alt={authorCardProps.author}
                className="w-20 h-20 rounded-full mx-auto object-cover border border-zinc-200 dark:border-zinc-700"
              />
            )}
            <div>
              <div className="font-bold text-base text-zinc-900 dark:text-zinc-100">
                {authorCardProps.author}
              </div>
              {authorCardProps.desc && (
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {authorCardProps.desc}
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 divide-x divide-zinc-200 dark:divide-zinc-800 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <Link href="/timeline" className="px-1 hover:opacity-75">
                <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {authorCardProps.postNum}
                </div>
                <div className="text-[11px] text-zinc-500">{isEn ? "Posts" : "日志"}</div>
              </Link>
              <Link href="/category" className="px-1 hover:opacity-75">
                <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {authorCardProps.catelogNum}
                </div>
                <div className="text-[11px] text-zinc-500">{isEn ? "Cats" : "分类"}</div>
              </Link>
              <Link href="/tag" className="px-1 hover:opacity-75">
                <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {authorCardProps.tagNum}
                </div>
                <div className="text-[11px] text-zinc-500">{isEn ? "Tags" : "标签"}</div>
              </Link>
            </div>
          </div>
        </aside>

        {/* Right Academic / Literary Reading Stream */}
        <div className="space-y-6">
          {articles.map((art) => (
            <article
              key={art.id}
              className="post-card rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 sm:px-10 py-8 space-y-5"
            >
              <header className="text-center space-y-2.5">
                <Link href={`/post/${getArticlePath(art)}`}>
                  <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 hover:opacity-75 transition">
                    {art.title}
                  </h2>
                </Link>
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{fmtDate(art.createdAt)}</span>
                  <span>|</span>
                  <Link
                    href={`/category/${encodeURIComponent(art.category)}`}
                    className="underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    {art.category}
                  </Link>
                </div>
              </header>
              <p className="text-[15px] leading-[1.9] text-zinc-700 dark:text-zinc-300">
                {art.private
                  ? isEn
                    ? "Encrypted article — click below to unlock."
                    : "此文章已加密，点击下方输入密码解锁阅读。"
                  : stripExcerpt(art.content, 240)}
              </p>
              <div className="text-center pt-2">
                <Link
                  href={`/post/${getArticlePath(art)}`}
                  className="inline-block border-2 border-zinc-900 dark:border-zinc-200 px-5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-900 transition"
                >
                  {readMoreLabel} »
                </Link>
              </div>
            </article>
          ))}
          {pageNav}
        </div>
      </div>
    );
  }

  // 4. CACTUS / PAPERMOD MINIMAL SHELL (terminal-cyber, minimal-mono): Zero Sidebar · Compact Monospace Archive Stream
  if (shell === "cactus") {
    const isTerm = Boolean(bp.terminalPrompt);
    return (
      <div
        data-theme-shell="cactus"
        className="max-w-3xl mx-auto px-3 sm:px-6 py-8 space-y-10"
      >
        {/* Minimal Intro Header */}
        <section className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
          {isTerm && (
            <div className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
              $ whoami &amp;&amp; ls -la ./posts
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 font-mono">
            {layoutProps.siteName}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
            {layoutProps.siteDesc || authorCardProps.desc}
          </p>
          <div className="flex flex-wrap gap-4 text-xs font-mono text-zinc-500 dark:text-zinc-400 pt-1">
            <span>{authorCardProps.author}</span>
            <Link href="/category" className="hover:underline">
              [{authorCardProps.catelogNum} {isEn ? "categories" : "分类"}]
            </Link>
            <Link href="/tag" className="hover:underline">
              [{authorCardProps.tagNum} {isEn ? "tags" : "标签"}]
            </Link>
            <a href="/llms.txt" className="hover:underline">
              [llms.txt]
            </a>
          </div>
        </section>

        {/* Ultra-Clean Chronological List */}
        <section className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
          {articles.map((art) => (
            <article
              key={art.id}
              className="py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 group"
            >
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5 min-w-0">
                <time className="font-mono text-xs text-zinc-500 dark:text-zinc-400 shrink-0 tabular-nums">
                  {fmtDate(art.createdAt)}
                </time>
                <div className="min-w-0">
                  <Link
                    href={`/post/${getArticlePath(art)}`}
                    className="text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:underline underline-offset-4"
                  >
                    {isTerm ? "> " : ""}
                    {art.title}
                  </Link>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-1">
                    {art.private ? "🔒 Encrypted" : stripExcerpt(art.content, 95)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-zinc-500">
                <span className="rounded border border-zinc-200 dark:border-zinc-800 px-1.5 py-0.5">
                  {art.category}
                </span>
              </div>
            </article>
          ))}
        </section>

        {pageNav}
      </div>
    );
  }

  // 5. BENTO ATELIER / SWISS BRUTALIST SHELL (atelier-bento, swiss-brutalist): 12-Col Bento Dashboard + 3-Col Visual Card Wall
  if (shell === "bento") {
    const brutal = Boolean(bp.brutalist);
    const featured = articles[0] || null;
    const gridPosts = currPage === 1 && featured ? articles.slice(1) : articles;
    const cardFrame = brutal
      ? "rounded-none border-2 border-zinc-900 dark:border-zinc-100 shadow-[4px_4px_0_0_#111] dark:shadow-[4px_4px_0_0_#f4f4f5]"
      : "rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm";

    return (
      <div
        data-theme-shell="bento"
        className="max-w-6xl mx-auto px-2 sm:px-4 py-4 space-y-6"
      >
        {/* Top 12-Col Bento Dashboard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: Inverted Spotlight Featured Post */}
          {featured && (
            <Link
              href={`/post/${getArticlePath(featured)}`}
              className={`lg:col-span-7 bg-zinc-900 dark:bg-zinc-950 text-white p-6 sm:p-8 flex flex-col justify-between min-h-[260px] group transition ${cardFrame}`}
            >
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className="uppercase tracking-wider text-amber-400">
                  {featured.top ? "★ FEATURED" : "● LATEST STORY"}
                </span>
                <span>{fmtDate(featured.createdAt)}</span>
              </div>
              <div className="space-y-3 my-4">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight group-hover:underline">
                  {featured.title}
                </h1>
                <p className="text-sm text-zinc-300 leading-relaxed line-clamp-3">
                  {featured.private
                    ? "Encrypted article"
                    : stripExcerpt(featured.content, 160)}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span>{featured.category}</span>
                <span className="text-white font-semibold">{readMoreLabel} →</span>
              </div>
            </Link>
          )}

          {/* Right 5 cols: Stacked Author KPI + Categories Bento Widgets */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-5">
            <div
              className={`bg-white dark:bg-zinc-900 p-5 flex items-center justify-between gap-4 ${cardFrame}`}
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-mono text-zinc-500 uppercase">
                  {layoutProps.siteName}
                </div>
                <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {authorCardProps.author}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                  {authorCardProps.desc || layoutProps.siteDesc}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center shrink-0">
                {[
                  { n: authorCardProps.postNum, l: isEn ? "Posts" : "文章" },
                  { n: authorCardProps.catelogNum, l: isEn ? "Cats" : "分类" },
                  { n: authorCardProps.tagNum, l: isEn ? "Tags" : "标签" },
                ].map((k) => (
                  <div
                    key={k.l}
                    className="rounded-lg bg-zinc-100 dark:bg-zinc-800 px-2.5 py-2"
                  >
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {k.n}
                    </div>
                    <div className="text-[10px] text-zinc-500">{k.l}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`bg-white dark:bg-zinc-900 p-5 space-y-3 ${cardFrame}`}>
              <div className="text-xs font-mono text-zinc-500 uppercase">
                {isEn ? "Explore Topics" : "分类导航"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.slice(0, 8).map((c) => (
                  <Link
                    key={c}
                    href={`/category/${encodeURIComponent(c)}`}
                    className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-900 transition"
                  >
                    {c}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3-Column Bento Card Wall */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {gridPosts.map((art, i) => (
            <article
              key={art.id}
              className={`post-card bg-white dark:bg-zinc-900 overflow-hidden flex flex-col justify-between transition ${cardFrame}`}
            >
              <div
                className="h-24 p-4 flex items-end justify-between text-white"
                style={{
                  background: art.cover
                    ? `center/cover url(${art.cover})`
                    : CARD_PALETTES[(i + 1) % CARD_PALETTES.length],
                }}
              >
                <span className="rounded bg-black/45 backdrop-blur px-2 py-0.5 text-[10px] font-mono">
                  {art.category}
                </span>
                <span className="text-[10px] font-mono bg-black/35 px-1.5 py-0.5 rounded">
                  {fmtDate(art.createdAt)}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <Link href={`/post/${getArticlePath(art)}`}>
                    <h2 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 hover:opacity-75 transition line-clamp-2">
                      {art.title}
                    </h2>
                  </Link>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                    {art.private ? "🔒 Encrypted" : stripExcerpt(art.content, 110)}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[11px] font-mono">
                  <span className="text-zinc-500 truncate">
                    {(art.tags || []).slice(0, 2).map((t) => `#${t}`).join(" ")}
                  </span>
                  <Link
                    href={`/post/${getArticlePath(art)}`}
                    className="font-semibold text-zinc-900 dark:text-zinc-100 shrink-0"
                  >
                    {readMoreLabel} →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>

        {pageNav}
      </div>
    );
  }

  return null;
}
