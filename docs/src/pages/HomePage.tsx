import {
  ArrowRight,
  Bot,
  Check,
  Code2,
  Copy,
  Database,
  Globe,
  Layers,
  MessageSquare,
  Palette,
  Plug,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const INSTALL_CMD =
  'curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh';

export function HomePage({ isEn }: { isEn: boolean }) {
  const [copied, setCopied] = useState(false);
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

  const bentoFeatures = [
    {
      icon: Layers,
      span: 'md:col-span-2',
      badge: 'Admin v2.0',
      title: isEn
        ? 'Modern Vite 6 + React 19 Studio (Zero Ant Design Pro)'
        : '告别 Ant Design Pro · 全新 Vite 6 + React 19 现代工作台',
      desc: isEn
        ? 'Linear-inspired minimalist UI with Tailwind CSS v4, Radix UI, ⌘K Command Palette, Recharts analytics, Bento ecosystem status cards, light/dark modes, and zero-cache auto-reload.'
        : '彻底移除 Umi 3 / React 17 / AntD 4 / Monaco，采用 Linear 极简工程美学、⌘K 全局命令面板、Bento 生态状态卡、亮暗响应式与防缓存自动刷新。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      icon: Code2,
      span: '',
      badge: 'AI-Native Editor',
      title: isEn ? 'Dual-Mode Editor (CodeMirror 6 ↔ TipTap)' : '双模式 AI-Native 编辑器',
      desc: isEn
        ? 'Lossless switch between Markdown source and WYSIWYG block mode. Slash commands, selection Inline AI + diff review, live GEO audit sidebar, KaTeX & Mermaid.'
        : '源码模式（CodeMirror 6）与富文本块级模式（TipTap）一键无损互切；内置 / Slash 命令、划词 Inline AI + Diff 对比回滚与右侧实时 SEO/GEO 体检。',
      to: `${prefix}/features/editor`,
    },
    {
      icon: Bot,
      span: '',
      badge: 'WebMCP + MCP',
      title: isEn ? 'Browser-Native WebMCP & Server MCP' : '浏览器原生 WebMCP + 服务端 MCP',
      desc: isEn
        ? 'Implements W3C WebMCP (document.modelContext + declarative form) across both storefront and admin, plus 20+ JSON-RPC 2.0 MCP Server tools for Claude/Codex.'
        : '完整兼容 W3C WebMCP 规范，前后台自动暴露 12 个浏览器工具；服务端内置 20+ JSON-RPC 2.0 MCP 工具，Claude / Codex 可直接写稿发布。',
      to: `${prefix}/features/ai-mcp`,
    },
    {
      icon: Search,
      span: 'md:col-span-2',
      badge: 'Full-Stack GEO & SEO',
      title: isEn
        ? 'Built for Search Engines & AI Answer Engines'
        : '全栈 SEO & GEO · 原生面向 AI 引擎优化',
      desc: isEn
        ? 'Dynamic /llms.txt & /llms-full.txt, /post/:slug.md & Accept: text/markdown negotiation, SSR JSON-LD (WebSite, Person, BlogPosting, BreadcrumbList, FAQPage), /feed.json, and AI crawler robots.txt presets.'
        : '自动生成 /llms.txt 与 /llms-full.txt、支持 /post/:slug.md 与 Accept: text/markdown 协商、首屏 SSR 完整 JSON-LD（含 FAQPage）、/feed.json 与后台 AI 爬虫策略一键切换。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      icon: Database,
      span: '',
      badge: 'Single Container',
      title: isEn ? 'Zero-Dep SQLite + MongoDB Dual Engine' : '单容器零依赖 SQLite + MongoDB 双引擎',
      desc: isEn
        ? 'Start in 3 seconds with Drizzle SQLite without external DBs, or keep 100% compatibility with existing MongoDB deployments. Built-in native comments replace Waline.'
        : '默认 Drizzle SQLite 单容器开箱即用，同时 100% 兼容老站 MongoDB；内置原生评论系统替代外挂 Waline，支持点赞防重、表情反应与一键迁移。',
      to: `${prefix}/features/sqlite`,
    },
    {
      icon: Palette,
      span: '',
      badge: '11 Themes · 12 Plugins',
      title: isEn ? 'Official Theme & Plugin Marketplaces' : '11 套原创主题 + 12 款内置插件',
      desc: isEn
        ? 'Fresh installs ship with the new Studio V2 theme (vanblog-v2), while upgraded sites keep their classic theme 100% untouched. Every theme & plugin has full i18n.'
        : '全新站点默认启用 vanblog-v2 新美学，老站升级 100% 保留原有默认主题像素级不变；全套主题与插件支持中/英/繁三语与官方市场直连。',
      to: `${prefix}/marketplace/themes`,
    },
    {
      icon: Terminal,
      span: '',
      badge: 'Agent Skill',
      title: isEn ? 'Official VanBlog Agent Skill' : '官方 VanBlog Agent Skill 运维包',
      desc: isEn
        ? 'Drop-in skill for Claude Code, Codex & Antigravity to deploy, upgrade, backup, troubleshoot, and publish articles via MCP automatically.'
        : '专为 Claude Code / Codex / Antigravity 打造的官方 Skill，一句话搞定 VanBlog 部署、升级、备份、排障与自动化发文。',
      to: `${prefix}/features/agent-skill`,
    },
  ];

  return (
    <div className="space-y-20 pb-24">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(99,102,241,0.14),transparent_60%)]" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-24 text-center relative">
          <Link
            to={`${prefix}/features/webmcp-geo`}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground hover:border-indigo-500/40 hover:text-foreground transition mb-6"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span>
              {isEn
                ? 'VanBlog v2.0.0 is here — React 19 Studio, Dual-Mode AI Editor, WebMCP & GEO'
                : 'VanBlog v2.0.0 正式发布 — React 19 新后台 · 双模式 AI 编辑器 · WebMCP & GEO'}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <h1 className="mx-auto max-w-4xl text-4xl sm:text-6xl font-bold tracking-tight leading-[1.1]">
            {isEn ? (
              <>
                The AI-Native, Zero-Dep{' '}
                <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 bg-clip-text text-transparent">
                  Full-Stack Blog Engine
                </span>
              </>
            ) : (
              <>
                面向 AI 时代的轻量、全栈、
                <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 bg-clip-text text-transparent">
                  零依赖个人博客引擎
                </span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
            {isEn
              ? 'One single lightweight Docker container with SQLite, native comments, modern React 19 Studio, Dual-Mode AI Editor, WebMCP + MCP Server, full-stack GEO, 11 i18n themes, and 12 plugins. Crafted by Mereith.'
              : '单容器内置 SQLite、原生评论、自动 HTTPS 与图床；全新 Vite + React 19 现代工作台、源码/富文本双模式 AI 编辑器、WebMCP + MCP 协议与全栈 GEO 加持。由 Mereith 持续维护。'}
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`${prefix}/guide/get-started`}
              className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-semibold text-background hover:opacity-90 transition shadow-sm"
            >
              <span>{isEn ? 'Get Started in 60s' : '一分钟快速部署'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="https://blog-demo.mereith.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition"
            >
              <span>{isEn ? 'Live Demo' : '在线演示站'}</span>
            </a>
            <Link
              to={`${prefix}/marketplace/themes`}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              <Palette className="h-4 w-4 text-indigo-500" />
              <span>{isEn ? '11 Themes' : '11 套主题市场'}</span>
            </Link>
            <Link
              to={`${prefix}/marketplace/plugins`}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
            >
              <Plug className="h-4 w-4 text-emerald-500" />
              <span>{isEn ? '12 Plugins' : '12 款插件市场'}</span>
            </Link>
          </div>

          {/* 1-Click Install Command */}
          <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-border bg-card/90 p-2 pl-4 flex items-center justify-between gap-2 text-left shadow-sm">
            <code className="truncate font-mono text-xs text-muted-foreground">
              <span className="text-indigo-500 select-none">$ </span>
              {INSTALL_CMD}
            </code>
            <button
              type="button"
              onClick={copyCmd}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-background transition shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isEn ? 'Copied' : '已复制') : isEn ? 'Copy' : '复制'}</span>
            </button>
          </div>

          {/* Quick Stats Bar */}
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            {[
              { k: isEn ? 'Docker Image' : '全栈镜像体积', v: '~165 MiB', sub: 'amd64 + arm64' },
              { k: isEn ? 'Official Themes' : '官方原创主题', v: '11', sub: 'vanblog-v2 + i18n' },
              { k: isEn ? 'Built-in Plugins' : '内置精选插件', v: '12', sub: 'Hooks + Slots' },
              { k: isEn ? 'AI Protocols' : 'AI 协议矩阵', v: 'MCP + WebMCP', sub: 'llms.txt + .md' },
            ].map((stat) => (
              <div key={stat.k} className="rounded-xl border border-border bg-card/70 p-3.5">
                <div className="text-[11px] text-muted-foreground">{stat.k}</div>
                <div className="mt-1 text-lg font-bold tracking-tight">{stat.v}</div>
                <div className="text-[11px] font-mono text-muted-foreground">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
              {isEn ? 'What is new in v2.0' : 'v2.0 核心架构升级'}
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
              {isEn ? 'Everything modern creators & AI agents need' : '为现代写作者与 AI Agent 打造的完整体系'}
            </h2>
          </div>
          <Link
            to={`${prefix}/changelog`}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {isEn ? 'View Full Changelog →' : '查看完整更新日志 →'}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bentoFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                to={feat.to}
                className={`group rounded-2xl border border-border bg-card p-6 transition hover:border-indigo-500/40 hover:shadow-md flex flex-col justify-between ${feat.span}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-foreground group-hover:bg-indigo-500/15 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-mono text-muted-foreground">
                      {feat.badge}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold tracking-tight">{feat.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{feat.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  <span>{isEn ? 'Learn more' : '查看详情'}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Screenshots Showcase */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
            {isEn ? 'Real Production Captures' : '实拍界面预览'}
          </div>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            {isEn ? 'Clean Studio & Effortless Reading' : '克制高效的现代后台与极速阅读前台'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: isEn ? 'v2.0 Admin Studio Dashboard' : 'v2.0 现代工作台仪表盘（Vite + React 19）',
              src: '/assets/v2/v2-admin-dashboard.png',
              fallback: '/assets/v1/v1-admin-ai-mcp.png',
            },
            {
              title: isEn
                ? 'AI-Native Dual-Mode Editor + Live GEO Audit'
                : 'AI-Native 双模式编辑器 + 实时 SEO/GEO 体检',
              src: '/assets/v2/v2-admin-editor.png',
              fallback: '/assets/v1/v1-admin-editor-ai.png',
            },
            {
              title: isEn ? 'Studio V2 Flagship Theme (New Installs)' : '全新官方旗舰主题 vanblog-v2（新站默认）',
              src: '/assets/v2/v2-storefront-studio.png',
              fallback: '/assets/desktop-light.png',
            },
            {
              title: isEn ? 'Official Theme & Plugin Marketplaces' : '官方主题市场（11 套）与插件市场（12 款）',
              src: '/assets/v2/v2-admin-themes.png',
              fallback: '/assets/v1/v1-admin-theme.png',
            },
          ].map((shot) => (
            <figure
              key={shot.title}
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs"
            >
              <div className="border-b border-border bg-muted/50 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                </div>
                <figcaption className="text-xs font-medium text-muted-foreground">
                  {shot.title}
                </figcaption>
              </div>
              <img
                src={shot.src}
                alt={shot.title}
                loading="lazy"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fbApplied) return;
                  img.dataset.fbApplied = '1';
                  img.src = shot.fallback;
                }}
                className="w-full aspect-[16/10] object-cover object-top bg-muted"
              />
            </figure>
          ))}
        </div>
      </section>

      {/* Community / Ecosystem Strip */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-500">
              <Globe className="h-4 w-4" />
              <span>{isEn ? 'Open Source · GPL-3.0 · Built by Mereith' : '开源免费 · GPL-3.0 · 由 Mereith 维护'}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              {isEn ? 'Ready to launch your AI-era blog?' : '准备好拥有属于自己的 AI 时代博客了吗？'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isEn
                ? 'Explore the interactive Theme & Plugin Marketplaces, test drive the live demo, or install the official VanBlog Agent Skill.'
                : '支持从 v0.54 / v1.x 无损平滑升级，也可直接体验演示站、浏览官方主题/插件市场，或试试作者打造的 VibeCoding 工具 VeryHappy。'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to={`${prefix}/guide/get-started`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background hover:opacity-90 transition"
            >
              <span>{isEn ? 'Read Docs' : '阅读部署文档'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href="https://www.mereith.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-xs font-medium hover:bg-muted transition"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{isEn ? "Mereith's Blog" : '作者博客'}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
