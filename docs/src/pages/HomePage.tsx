import { ArrowRight, ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const INSTALL_CMD =
  'curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh';

const FEATURED_THEMES = [
  { id: 'vanblog-v2', zh: 'Studio 2.0（studio 骨架 · 新站默认）', en: 'Studio 2.0 (studio shell · Default)', tag: 'studio' },
  { id: 'fluid-glass', zh: '流光大图（fluid 骨架 · Hexo Fluid 风格）', en: 'Fluid Glass (fluid shell · Hexo Fluid)', tag: 'fluid' },
  { id: 'next-scholar', zh: '学术经典（next-rail 骨架 · Hexo NexT 风格）', en: 'NexT Scholar (next-rail shell · Hexo NexT)', tag: 'next-rail' },
  { id: 'terminal-cyber', zh: '终端极客（cactus 骨架 · Hexo Cactus 风格）', en: 'Terminal Cyber (cactus shell · Hexo Cactus)', tag: 'cactus' },
];

export function HomePage({ isEn }: { isEn: boolean }) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'editor' | 'storefront' | 'themes'>('dashboard');
  const [themeStripDark, setThemeStripDark] = useState(false);
  const prefix = isEn ? '/en' : '';

  const copyCmd = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const stageTabs = [
    {
      id: 'dashboard' as const,
      label: isEn ? '01 Studio Admin' : '01 现代工作台',
      url: 'blog-demo.mereith.com/admin/welcome',
      src: '/assets/v2/v2-admin-dashboard.png',
      caption: isEn
        ? 'Vite 6 + React 19 + Tailwind v4. Zero Ant Design Pro.'
        : 'Vite 6 + React 19 + Tailwind v4，彻底移除 Ant Design Pro。',
    },
    {
      id: 'editor' as const,
      label: isEn ? '02 Dual-Mode Editor' : '02 双模式 AI 编辑器',
      url: 'blog-demo.mereith.com/admin/editor',
      src: '/assets/v2/v2-admin-editor.png',
      caption: isEn
        ? 'Lossless CodeMirror 6 ↔ TipTap switch, Inline AI Diff & live GEO audit.'
        : 'CodeMirror 6 源码与 TipTap 富文本双向无损互切，内置划词 AI Diff 与 GEO 体检。',
    },
    {
      id: 'storefront' as const,
      label: isEn ? '03 Studio 2.0 Theme' : '03 前台 2.0 主题',
      url: 'blog-demo.mereith.com',
      src: '/assets/themes/vanblog-v2-light.webp',
      caption: isEn
        ? 'Default on fresh installs. Existing sites keep their active theme untouched.'
        : '全新站点默认启用 vanblog-v2，老站升级 100% 保留原有主题不变。',
    },
    {
      id: 'themes' as const,
      label: isEn ? '04 11 Themes' : '04 主题市场',
      url: 'blog-demo.mereith.com/admin/site/theme',
      src: '/assets/v2/v2-admin-themes.png',
      caption: isEn
        ? '11 handcrafted i18n themes synced via /marketplace/themes.json.'
        : '11 套原创多语言主题，后台与官方注册表实时同步，一键热切换。',
    },
  ];

  const currentStage = stageTabs.find((s) => s.id === activeTab) || stageTabs[0];

  const specCells = [
    {
      num: '01',
      tag: 'ADMIN STUDIO',
      title: isEn ? 'Vite 6 + React 19 management console' : 'Vite 6 + React 19 管理后台',
      body: isEn
        ? 'Rewritten from scratch with Tailwind CSS v4, Radix UI, Recharts, TanStack Table, and ⌘K command palette. Zero-cache auto-reload on upgrade, full zh-CN / en / zh-TW locales, 100% /api/admin/* parity.'
        : '移除 Umi 3、React 17、AntD 4 与 Monaco。采用 Tailwind CSS v4、Radix UI、Recharts 与 ⌘K 全局命令面板，内置版本指纹自动刷新与简/英/繁三语，完整兼容既有后台路由与协作者权限。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      num: '02',
      tag: 'DUAL-MODE EDITOR',
      title: isEn ? 'CodeMirror 6 ↔ TipTap lossless editor' : '源码与富文本双模式 AI 编辑器',
      body: isEn
        ? 'Switch freely between Markdown source and WYSIWYG block mode without losing GFM tables, task lists, assembly highlights, KaTeX, Mermaid, or <!-- more -->. Slash commands, Inline AI Diff with auto-snapshots, and live GEO scoring.'
        : 'CodeMirror 6 与 TipTap 一键无损切换，完整保留表格、任务清单、汇编高亮行号、KaTeX、Mermaid 与 <!-- more -->。支持 / 命令、划词 Inline AI 逐行 Diff（替换前自动存快照）与右侧 GEO 体检。',
      to: `${prefix}/features/editor`,
    },
    {
      num: '03',
      tag: 'WEBMCP + MCP',
      title: isEn ? 'Native browser WebMCP & 23-tool MCP server' : '浏览器 WebMCP + 服务端 MCP',
      body: isEn
        ? 'Registers 6 storefront and 6 admin tools into document.modelContext alongside declarative <form toolname="post_comment">. Pairs with the /api/mcp JSON-RPC 2.0 endpoint for Claude Code, Codex, and Cursor.'
        : '原生兼容 W3C WebMCP（document.modelContext 与声明式评论表单），前后台共暴露 12 个浏览器工具；服务端提供 23 个标准 MCP 工具，Claude Code、Codex 可直接读写与发布文章。',
      to: `${prefix}/features/ai-mcp`,
    },
    {
      num: '04',
      tag: 'FULL-STACK GEO',
      title: isEn ? 'Engineered for search & AI answer engines' : '面向搜索引擎与 AI 的全栈 GEO',
      body: isEn
        ? 'Dynamic /llms.txt and /llms-full.txt (excluding private/hidden posts), /post/:slug.md & Accept: text/markdown negotiation with canonical headers, SSR JSON-LD (WebSite, Person, BlogPosting, BreadcrumbList, FAQPage), /feed.json, and AI crawler robots.txt presets.'
        : '动态输出 /llms.txt 与 /llms-full.txt（自动隔离加密/隐藏文章），支持 /post/:slug.md 与 Accept: text/markdown 内容协商、首屏 SSR 完整 JSON-LD（含 FAQPage）、/feed.json 与 AI 爬虫 robots.txt 预设。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      num: '05',
      tag: 'ZERO-DEP RUNTIME',
      title: isEn ? 'Single-container SQLite + native comments' : '单容器 SQLite + 原生内置评论',
      body: isEn
        ? 'Runs in a single 165 MiB Alpine container with Drizzle SQLite, automatic Caddy HTTPS, S3/R2/local WebP image hosting, and built-in native comments replacing external Waline. Existing MongoDB deployments upgrade automatically.'
        : '165 MiB 单容器内置 Drizzle SQLite、Caddy 自动 HTTPS、原生 S3/R2/本地 WebP 图床与 100% 原生评论系统（彻底取代外挂 Waline）。老版本 MongoDB 自动探测兼容，零修改平滑升级。',
      to: `${prefix}/features/sqlite`,
    },
    {
      num: '06',
      tag: 'THEME ENGINE V2 · HEADLESS CMS',
      title: isEn ? '6 Layout Shells, Headless CMS & Hexo Bridge' : '6 大独立主题骨架 + Headless CMS & Hexo 桥接',
      body: isEn
        ? 'Real structural layout switching (studio, fluid, next-rail, cactus, bento, classic) + .vbtheme.json import/export. Or run VanBlog purely as a Headless CMS with /api/public/cms/export, webhooks, @vanblog/hexo-bridge, and official Agent Skills.'
        : '告别同骨架换皮：内置 6 套独立 DOM 骨架与 .vbtheme.json 导入导出；也可开启纯 Headless CMS 模式，搭配 @vanblog/hexo-bridge 驱动任意 Hexo 主题，并提供官方运维与主题开发 Skills。',
      to: `${prefix}/features/headless-cms-hexo`,
    },
  ];

  return (
    <div className="pb-20">
      {/* Asymmetric Left-Aligned Architectural Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Crisp Typographic Spec Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
                <span className="inline-flex items-center gap-1.5 text-accent font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  v2.1.0
                </span>
                <span>/</span>
                <span className="tabular-nums">6 Shells</span>
                <span>/</span>
                <span>Headless CMS + Hexo</span>
              </div>

              <h1
                className="font-semibold tracking-[-0.035em] leading-[1.12] text-foreground"
                style={{ fontSize: 'clamp(2.15rem, 3.6vw, 3.2rem)' }}
              >
                {isEn ? (
                  'A fast, AI-native blog engine in one container.'
                ) : (
                  <>
                    单容器、AI 原生
                    <br />
                    全栈个人博客引擎。
                  </>
                )}
              </h1>

              <p className="text-[15px] leading-[1.7] text-muted-foreground max-w-[46ch]">
                {isEn
                  ? 'Built with Drizzle SQLite, native comments, Vite 6 + React 19 Studio, lossless Dual-Mode AI Editor, W3C WebMCP, and full-stack GEO. Zero external databases required. Maintained by Mereith.'
                  : '单容器内置 Drizzle SQLite、原生评论、自动 HTTPS 与图床；全新 Vite 6 + React 19 后台、源码/富文本双模式 AI 编辑器、浏览器 WebMCP 与全栈 GEO，由 Mereith 持续维护。'}
              </p>

              {/* Single Primary CTA + Secondary Text Links */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={`${prefix}/guide/get-started`}
                  className="inline-flex h-10 items-center gap-2 bg-foreground px-5 text-[13px] font-semibold text-background hover:opacity-90 transition"
                >
                  <span>{isEn ? 'Deploy in 60 seconds' : '一分钟部署'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href="https://blog-demo.mereith.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 border border-border bg-card px-4 text-[13px] text-foreground hover:bg-muted transition"
                >
                  <span>{isEn ? 'Live Demo (2.0)' : '体验 2.0 演示站'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </a>
                <Link
                  to={`${prefix}/marketplace/themes`}
                  className="inline-flex h-10 items-center gap-1 px-2 text-[13px] text-muted-foreground hover:text-foreground transition"
                >
                  <span>{isEn ? 'Browse 11 Themes' : '浏览 11 套主题'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Terminal Deploy Command Bar */}
              <div className="border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-[11px] font-mono text-muted-foreground">
                  <span>QUICK INSTALL · LINUX / MACOS / DOCKER</span>
                  <button
                    type="button"
                    onClick={copyCmd}
                    className="inline-flex items-center gap-1 text-foreground hover:text-accent transition cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? (isEn ? 'COPIED' : '已复制') : isEn ? 'COPY' : '复制'}</span>
                  </button>
                </div>
                <div className="px-3 py-2.5">
                  <code className="font-mono text-[12px] leading-relaxed text-foreground break-all block">
                    <span className="text-accent select-none mr-1.5">$</span>
                    {INSTALL_CMD}
                  </code>
                </div>
              </div>
            </div>

            {/* Right: Interactive Live Specimen Stage */}
            <div className="lg:col-span-7 border border-border bg-card">
              {/* Stage Switcher Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-border bg-muted/50 text-[12px]">
                {stageTabs.map((tab) => {
                  const active = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-2.5 text-left font-mono transition border-r border-border last:border-r-0 cursor-pointer ${
                        active
                          ? 'bg-card text-foreground font-semibold border-b-2 border-b-accent -mb-px'
                          : 'text-muted-foreground hover:text-foreground hover:bg-card/60'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Minimal Browser Chrome */}
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2 bg-card text-[11px] font-mono text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full border border-border" />
                  <span className="h-2 w-2 rounded-full border border-border" />
                  <span className="h-2 w-2 rounded-full border border-border" />
                </div>
                <span className="truncate px-3">{currentStage.url}</span>
                <a
                  href="https://blog-demo.mereith.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground inline-flex items-center gap-0.5 shrink-0"
                >
                  <span>LIVE</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>

              {/* Crisp Real Capture */}
              <div className="bg-muted/40 overflow-hidden">
                <img
                  src={currentStage.src}
                  alt={currentStage.label}
                  className="w-full aspect-[16/10] object-cover object-top block"
                />
              </div>

              <div className="border-t border-border px-4 py-2.5 text-[12px] text-muted-foreground flex items-center justify-between gap-4">
                <span>{currentStage.caption}</span>
                <span className="font-mono text-[11px] shrink-0 hidden sm:inline">REAL CAPTURE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural 4-Column Metric Strip */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border">
            {[
              {
                val: '165 MiB',
                label: isEn ? 'All-in-one Docker image' : '全栈单容器镜像体积',
                meta: 'linux/amd64 · linux/arm64',
              },
              {
                val: '11 / 6',
                label: isEn ? 'Official themes · Layout shells' : '官方主题 · 独立布局骨架',
                meta: isEn ? 'studio · fluid · next · cactus · bento' : '含 22 张真机明暗实拍与导入导出',
              },
              {
                val: '12',
                label: isEn ? 'Built-in production plugins' : '内置精选官方插件',
                meta: isEn ? 'Lifecycle hooks & UI slots' : '钩子沙箱 · 前台插槽',
              },
              {
                val: '12 + 23',
                label: isEn ? 'WebMCP + Server MCP tools' : 'WebMCP + 服务端 MCP 工具',
                meta: '/llms.txt · .md · JSON-LD',
              },
            ].map((m) => (
              <div key={m.label} className="py-6 px-2 sm:px-6 first:pl-0 last:pr-0">
                <div className="text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {m.val}
                </div>
                <div className="mt-1 text-[13px] text-foreground">{m.label}</div>
                <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{m.meta}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real-Render Theme Gallery Strip (Preview 4 Flagship Themes Live) */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
                {isEn ? 'THEME SPECIMENS · REAL RENDERS' : '官方主题实拍 · 明暗实时切换'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {isEn ? 'Six structural shells, eleven original themes.' : '6 套独立布局骨架，11 套原创主题，真正各有风貌。'}
              </h2>
              <p className="text-[14px] text-muted-foreground max-w-[58ch]">
                {isEn
                  ? 'Not a CSS skin swap: Studio, Hexo Fluid, Hexo NexT, Hexo Cactus, Bento Magazine, and Classic each render their own layout architecture. Fresh installs default to Studio 2.0; classic default sites stay 100% unchanged.'
                  : '不再是千篇一律的换色皮肤：Studio 编排、Fluid 大图、NexT 左侧栏、Cactus 极简终端、Bento 杂志网格与 Classic 经典各自拥有独立 DOM 骨架；也支持纯 Headless CMS 对接任意 Hexo 主题。'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex border border-border bg-card p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setThemeStripDark(false)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 transition cursor-pointer ${
                    !themeStripDark ? 'bg-foreground text-background font-semibold' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Light' : '亮色'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setThemeStripDark(true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 transition cursor-pointer ${
                    themeStripDark ? 'bg-foreground text-background font-semibold' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Dark' : '暗色'}</span>
                </button>
              </div>
              <Link
                to={`${prefix}/marketplace/themes`}
                className="inline-flex h-9 items-center gap-1.5 border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-muted transition"
              >
                <span>{isEn ? 'All 11 Themes' : '查看全部 11 套'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURED_THEMES.map((item) => (
              <Link
                key={item.id}
                to={`${prefix}/marketplace/themes?preview=${item.id}`}
                className="group border border-border bg-card transition hover:border-foreground/40 block"
              >
                <div className="flex items-center justify-between border-b border-border px-3.5 py-2 text-[12px]">
                  <span className="font-semibold text-foreground">{isEn ? item.en : item.zh}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">{item.id}</span>
                </div>
                <div className="overflow-hidden bg-muted/40">
                  <img
                    src={`/assets/themes/${item.id}-${themeStripDark ? 'dark' : 'light'}.webp`}
                    alt={isEn ? item.en : item.zh}
                    loading="lazy"
                    className="w-full aspect-[16/10] object-cover object-top block transition duration-300 group-hover:scale-[1.01]"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Architectural 6-Cell Engineering Matrix (1px Hairline Grid) */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
                {isEn ? 'ARCHITECTURE SPECIFICATION' : 'v2.0 工程架构规格'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {isEn ? 'Six subsystems, engineered as one.' : '六大核心子系统，一体化交付。'}
              </h2>
            </div>
            <Link
              to="/changelog"
              className="text-xs font-mono text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
            >
              <span>{isEn ? 'READ FULL CHANGELOG' : '查看完整更新日志'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-border">
            {specCells.map((cell) => (
              <Link
                key={cell.num}
                to={cell.to}
                className="group border-r border-b border-border bg-card p-6 sm:p-7 flex flex-col justify-between gap-6 hover:bg-muted/40 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span className="tabular-nums text-accent font-medium">{cell.num}</span>
                    <span>{cell.tag}</span>
                  </div>
                  <h3 className="text-[16px] font-semibold tracking-tight text-foreground">
                    {cell.title}
                  </h3>
                  <p className="text-[13.5px] leading-[1.68] text-muted-foreground">{cell.body}</p>
                </div>
                <div className="inline-flex items-center gap-1 font-mono text-[11px] text-foreground group-hover:text-accent transition">
                  <span>{isEn ? 'SPECIFICATION' : '阅读文档'}</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Closing Row */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8 pt-14">
        <div className="border border-border bg-card p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="font-mono text-[11px] text-muted-foreground uppercase">
              GPL-3.0 · MAINTAINED BY MEREITH
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
              {isEn
                ? 'Upgrade from v0.54 or v1.x with zero schema friction.'
                : '从 v0.54 / v1.x 无损升级，或 60 秒部署新站点。'}
            </h2>
            <p className="text-[14px] text-muted-foreground">
              {isEn
                ? 'Explore the interactive Theme & Plugin Marketplaces, inspect the live 2.0 Demo, or read the author’s blog.'
                : '支持直接拉取 latest 镜像平滑升级；也可浏览主题/插件市场、体验 2.0 演示站，或访问作者博客。'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to={`${prefix}/guide/get-started`}
              className="inline-flex h-10 items-center gap-1.5 bg-foreground px-5 text-xs font-semibold text-background hover:opacity-90 transition"
            >
              <span>{isEn ? 'Getting Started' : '部署指南'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to={`${prefix}/marketplace/plugins`}
              className="inline-flex h-10 items-center gap-1.5 border border-border px-4 text-xs text-foreground hover:bg-muted transition"
            >
              <span>{isEn ? '12 Plugins' : '12 款插件市场'}</span>
            </Link>
            <a
              href="https://www.mereith.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1 border border-border px-4 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              <span>www.mereith.com</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
