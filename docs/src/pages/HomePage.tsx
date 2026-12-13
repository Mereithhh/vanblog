import { ArrowRight, ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const INSTALL_CMD =
  'curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh';

const FEATURED_THEMES = [
  { id: 'vanblog-v2', zh: 'Studio 2.0（新站默认）', en: 'Studio 2.0 (Default)', tag: 'studio' },
  { id: 'fluid-glass', zh: '流光大图（Hexo Fluid 风格）', en: 'Fluid Glass (Hexo Fluid)', tag: 'fluid' },
  { id: 'research-folio', zh: '学术主页', en: 'Research Folio', tag: 'academic' },
  { id: 'terminal-cyber', zh: '终端极客（Hexo Cactus 风格）', en: 'Terminal Cyber (Hexo Cactus)', tag: 'cactus' },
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
      label: isEn ? '01 Studio Admin' : '01 工作台',
      url: 'blog-demo.mereith.com/admin/welcome',
      src: '/assets/v2/v2-admin-dashboard.png',
      caption: isEn ? 'Find drafts, recent posts and new comments in one place.' : '从工作台接着写草稿，查看最近的文章和评论。',
    },
    {
      id: 'editor' as const,
      label: isEn ? '02 Editor' : '02 编辑器',
      url: 'blog-demo.mereith.com/admin/editor',
      src: '/assets/v2/v2-admin-editor.png',
      caption: isEn ? 'Write in Markdown or rich text. Compare suggested edits before applying them.' : '用 Markdown 或富文本写作，逐行检查 AI 建议后再替换原文。',
    },
    {
      id: 'storefront' as const,
      label: isEn ? '03 Blog' : '03 博客首页',
      url: 'blog-demo.mereith.com',
      src: '/assets/themes/vanblog-v2-light.webp?v=2.2.0',
      caption: isEn ? 'Each theme has its own navigation. Research Folio groups papers, projects and notes by category. New blogs start with Studio. Upgrading keeps your current theme.' : '每套主题有独立的导航布局。学术主页可按分类展示论文、项目和研究笔记。新站默认使用 Studio，升级时保留当前主题。',
    },
    {
      id: 'themes' as const,
      label: isEn ? '04 Themes' : '04 主题市场',
      url: 'blog-demo.mereith.com/admin/site/theme',
      src: '/assets/v2/v2-admin-themes.png',
      caption: isEn ? 'Compare layouts and choose a theme for your posts.' : '从 12 套主题中选择适合自己文章的排版。',
    },
  ];

  const currentStage = stageTabs.find((s) => s.id === activeTab) || stageTabs[0];

  const specCells = [
    {
      num: '01',
      tag: 'WRITING',
      title: isEn ? 'Pick up a draft' : '接着写上次的草稿',
      body: isEn ? 'Open a draft from the dashboard. Use revision history to recover a paragraph you cut.' : '从工作台打开草稿。上次删掉的段落，可以在历史版本里找回来。',
      to: `${prefix}/features/editor`,
    },
    {
      num: '02',
      tag: 'PREVIEW',
      title: isEn ? 'Check a tutorial before publishing' : '先看看读者会看到什么',
      body: isEn ? 'Preview code, equations and diagrams. Switch between Markdown and rich text as you write.' : '边写边看代码、公式和流程图的排版。习惯用鼠标排版时，可以切到富文本。',
      to: `${prefix}/features/editor`,
    },
    {
      num: '03',
      tag: 'EDITING',
      title: isEn ? 'Review AI suggestions line by line' : '逐行检查 AI 改动',
      body: isEn ? 'Connect a model, select a passage and compare the proposed edits with the original before saving.' : '接入自己的模型，选中一段话让它精简或纠错。对比原文后，再决定是否采用。',
      to: `${prefix}/features/ai-mcp`,
    },
    {
      num: '04',
      tag: 'DISCOVERY',
      title: isEn ? 'Share public posts with other tools' : '让其他工具读取公开文章',
      body: isEn ? 'Readers can subscribe by RSS. Tools can fetch a Markdown version of a public post by adding .md to its URL.' : '读者可以订阅 RSS。给公开文章的地址加上 .md，其他工具就能获取 Markdown 原文。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      num: '05',
      tag: 'STORAGE',
      title: isEn ? 'Keep your data on your server' : '自己保管文章、评论和图片',
      body: isEn ? 'SQLite stores posts and comments in one file. Keep uploads on disk or use S3-compatible storage.' : 'SQLite 把文章和评论保存在一个数据库文件里。图片可以放在本机，也可以放到 S3 兼容的对象存储。',
      to: `${prefix}/features/sqlite`,
    },
    {
      num: '06',
      tag: 'HEXO',
      title: isEn ? 'Keep your Hexo theme' : '继续使用喜欢的 Hexo 主题',
      body: isEn ? 'Write in VanBlog and pull published posts into Hexo. A webhook can trigger a site rebuild after each change.' : '在 VanBlog 写作，把公开文章同步到 Hexo。发布后可以用 Webhook 通知站点重新构建。',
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
                  v2.2.2
                </span>
                <span>/</span>
                <span className="tabular-nums">{isEn ? 'Self-hosted' : '自己搭建'}</span>
                <span>/</span>
                <span>Docker · SQLite</span>
              </div>

              <h1
                className="font-semibold tracking-[-0.035em] leading-[1.12] text-foreground"
                style={{ fontSize: 'clamp(2.15rem, 3.6vw, 3.2rem)' }}
              >
                {isEn ? (
                  'A blog of your own, on your own server.'
                ) : (
                  <>
                    写自己的博客，
                    <br />
                    用自己的服务器。
                  </>
                )}
              </h1>

              <p className="text-[15px] leading-[1.7] text-muted-foreground max-w-[46ch]">
                {isEn
                  ? 'Run one Docker container to start writing. Upload photos, preview a post and reply to readers in the same dashboard. SQLite and comments are built in.'
                  : '一个 Docker 容器就能启动，数据库和评论系统都已内置。打开浏览器就能写文章、上传照片、预览排版和回复读者。'}
              </p>

              {/* Single Primary CTA + Secondary Text Links */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={`${prefix}/guide/get-started`}
                  className="inline-flex h-10 items-center gap-2 bg-foreground px-5 text-[13px] font-semibold text-background hover:opacity-90 transition"
                >
                  <span>{isEn ? 'Installation guide' : '查看部署步骤'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href="https://blog-demo.mereith.com/admin/user/login"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 border border-border bg-card px-4 text-[13px] text-foreground hover:bg-muted transition"
                >
                  <span>{isEn ? 'Try the editor' : '试写一篇文章'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </a>
                <Link
                  to={`${prefix}/marketplace/themes`}
                  className="inline-flex h-10 items-center gap-1 px-2 text-[13px] text-muted-foreground hover:text-foreground transition"
                >
                  <span>{isEn ? 'Browse 12 Themes' : '浏览 12 套主题'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <p className="text-sm text-muted-foreground">
                {isEn ? 'Public demo · Username and password are both demo. Some changes are disabled.' : '公开演示站的用户名和密码都是 demo。部分保存操作已关闭，请勿输入私人信息。'}
              </p>
              <div className="border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-[11px] font-mono text-muted-foreground">
                  <span>{isEn ? 'Installation script' : '安装脚本'}</span>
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
                  href={`https://${currentStage.url}`}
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
                <span className="font-mono text-[11px] shrink-0 hidden sm:inline">{isEn ? 'SAMPLE PREVIEW' : '示例预览'}</span>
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
                val: '≈165 MiB',
                label: isEn ? 'All-in-one Docker image' : '全栈单容器镜像体积',
                meta: 'linux/amd64 · linux/arm64',
              },
              {
                val: '12 / 7',
                label: isEn ? 'Themes · Layouts' : '官方主题 · 页面布局',
                meta: isEn ? 'Light and dark previews' : '亮色与暗色预览',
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
                {isEn ? 'Choose a layout for what you write.' : '你常写什么，就选什么排版。'}
              </h2>
              <p className="text-[14px] text-muted-foreground max-w-[58ch]">
                {isEn
                  ? 'Try a compact archive for short notes, an illustrated cover for travel stories or a grid for your portfolio.'
                  : '写技术笔记可以选紧凑的日期列表，写旅行日记可以让照片和文字交替出现，展示作品可以用封面网格。'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                <span>{isEn ? 'All 12 Themes' : '查看全部 12 套'}</span>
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
                    src={`/assets/themes/${item.id}-${themeStripDark ? 'dark' : 'light'}.webp?v=2.2.0`}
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
                {isEn ? 'FEATURES' : '常用功能'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {isEn ? 'From a first draft to a published post' : '从第一段草稿到正式发布'}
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
                ? 'Ready to set up your blog?'
                : '准备好搭建自己的博客了吗？'}
            </h2>
            <p className="text-[14px] text-muted-foreground">
              {isEn
                ? 'Follow the Docker guide for a new site. Back up your database and uploads before upgrading an existing site.'
                : '新站从 Docker 部署指南开始。已有站点升级前，请先备份数据库和上传的文件。'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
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
