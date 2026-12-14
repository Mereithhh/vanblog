import { CoverArt } from '../../../packages/website/components/ThemeLayouts/CoverArt';
import { Archive, Braces, FilePenLine, Rss, History, WandSparkles, Terminal, ArrowRight, ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const INSTALL_CMD =
  'curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh';

const FEATURED_THEMES = [
  { id: 'vanblog-v2', zh: 'Studio 2.0', en: 'Studio 2.0' },
  { id: 'fluid-glass', zh: '流光大图', en: 'Fluid Glass' },
  { id: 'research-folio', zh: '学术主页', en: 'Research Folio' },
  { id: 'terminal-cyber', zh: '终端极客', en: 'Terminal Cyber' },
];

export function HomePage({ isEn, dark }: { isEn: boolean; dark: boolean }) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'manual'>('idle');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'editor' | 'storefront' | 'themes'>('storefront');
  const [stripMode, setStripMode] = useState<boolean>();
  const themeStripDark = stripMode ?? dark;
  const prefix = isEn ? '/en' : '';

  const copyCmd = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopyState('done');
    } catch {
      const node = document.getElementById('install-command');
      if (node) window.getSelection()?.selectAllChildren(node);
      setCopyState('manual');
    } finally {
      setTimeout(() => setCopyState('idle'), 2600);
    }
  };

  const mode = dark ? 'dark' : 'light';
  const stageTabs = [
    {
      id: 'storefront' as const,
      label: isEn ? 'Blog' : '博客',
      url: 'blog-demo.mereith.com',
      src: '/assets/themes/vanblog-v2-' + mode + '.webp?v=2.3.0',
      caption: isEn ? 'New blogs start with Studio. Upgrades keep your existing theme.' : '新站默认使用 Studio，升级会保留你当前的主题。',
    },
    {
      id: 'dashboard' as const,
      label: isEn ? 'Dashboard' : '工作台',
      url: 'blog-demo.mereith.com/admin/welcome',
      src: '/assets/v2/admin-dashboard-' + mode + '.webp',
      caption: isEn ? 'Find drafts, recent posts and new comments in one place.' : '从工作台接着写草稿，查看最近的文章和评论。',
    },
    {
      id: 'editor' as const,
      label: isEn ? 'Editor' : '编辑器',
      url: 'blog-demo.mereith.com/admin/editor',
      src: '/assets/v2/admin-editor-' + mode + '.webp',
      caption: isEn ? 'Write in Markdown or rich text. Compare suggested edits before applying them.' : '用 Markdown 或富文本写作，逐行检查 AI 建议后再替换原文。',
    },
    {
      id: 'themes' as const,
      label: isEn ? 'Themes' : '主题',
      url: 'blog-demo.mereith.com/admin/site/theme',
      src: '/assets/v2/admin-themes-' + mode + '.webp',
      caption: isEn ? 'Compare layouts and choose a theme for your posts.' : '从 12 套主题中选择适合自己文章的排版。',
    },
  ];

  const currentStage = stageTabs.find((s) => s.id === activeTab) || stageTabs[0];

  const specCells = [
    {
      icon: WandSparkles,
      title: isEn ? 'Built-in Agent copilot (⌘J)' : '后台内置对话式 Agent（⌘J）',
      body: isEn
        ? 'Chat inside the studio (desktop drawer + mobile sheet) to draft, analyze PV/UV traffic, edit site/theme/plugin config, and attach custom external MCP servers across 50 native tools.'
        : '在后台随时对话写稿、润色、做 PV/UV 流量与内容健康分析、直接修改站点配置/菜单/友链/主题/插件，还支持外接任意自定义 MCP Server 与自定义 Skills。',
      to: `${prefix}/features/ai-mcp`,
    },
    {
      icon: Rss,
      title: isEn ? 'GEO & AI-search native' : 'GEO 与 AI 检索原生友好',
      body: isEn
        ? 'Ship /llms.txt, /llms-full.txt, /post/:slug.md, Accept: text/markdown, SSR JSON-LD, JSON Feed, and AI crawler robots.txt presets out of the box.'
        : '开箱提供 /llms.txt、/llms-full.txt、文章 .md 直出、SSR JSON-LD、JSON Feed 与 AI 爬虫预设，让搜索引擎和 AI 助手准确引用你的内容。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      icon: FilePenLine,
      title: isEn ? 'Dual-mode AI editor' : '双模式无损编辑器',
      body: isEn
        ? 'Switch losslessly between CodeMirror 6 Markdown and TipTap rich text, with live code/KaTeX/Mermaid preview and line-by-line Inline AI diffs.'
        : 'CodeMirror 6 源码与 TipTap 富文本一键无损互切，实时预览代码、公式和流程图，划词即可逐行 Diff 润色。',
      to: `${prefix}/features/editor`,
    },
    {
      icon: Braces,
      title: isEn ? 'MCP, WebMCP & Agent Skills' : 'AI 友好：MCP + WebMCP + Skills',
      body: isEn
        ? 'Expose /api/mcp and browser WebMCP tools, plus npx skills add Mereithhh/vanblog so Claude Code or Codex can operate your blog natively.'
        : '同时提供服务端 /api/mcp、浏览器 WebMCP 和官方 Agent Skill，方便外部 Coding Agent 无缝接管写作与站点维护。',
      to: `${prefix}/features/agent-skill`,
    },
    {
      icon: History,
      title: isEn ? 'Customizable & Headless CMS' : '高度可定制，二次开发友好',
      body: isEn
        ? '12 trilingual themes across 7 shells, .vbtheme.json bundles, 12 plugins, pure Headless CMS APIs, and @vanblog/hexo-bridge with webhook rebuilds.'
        : '12 套多骨架主题、.vbtheme.json 导入导出、12 款插件以及纯 Headless CMS / Hexo 桥接，既能开箱用也方便深度二开。',
      to: `${prefix}/features/headless-cms-hexo`,
    },
    {
      icon: Archive,
      title: isEn ? 'One container, zero lock-in' : '单容器自托管，数据完全归你',
      body: isEn
        ? 'Built-in SQLite (or existing MongoDB), native comments with forbidden-word filters, S3/R2/WebP image hosting, and automatic HTTPS in ~165 MB.'
        : '约 165 MB 单容器内置 SQLite（兼容 MongoDB）、原生评论防垃圾、S3/R2/WebP 图床和自动 HTTPS，所有数据稳稳留在自己服务器上。',
      to: `${prefix}/features/sqlite`,
    },
  ];

  return (
    <div className="studio-home">
      <section className="studio-intro">
        <div>
          <Link to="/changelog" className="studio-release">
            VanBlog 2.4.0 <span>·</span> {isEn ? 'What’s new' : '更新日志'} <ArrowRight size={15} />
          </Link>
          <h1>{isEn ? <>An AI-native blog.<br /><em>Built for the AI era.</em></> :
            <>AI 时代的新博客，<br /><em>跑在自己的服务器上。</em></>}</h1>
          <p>{isEn
            ? 'Built-in studio Agent (⌘J · 50 tools + custom external MCP), full-stack GEO, WebMCP, 12 multi-shell themes, and Headless CMS — all in one ~165 MB Docker container with SQLite.'
            : '内置对话式 Agent（⌘J · 50 原生工具 + 外接自定义 MCP）、全栈 GEO、WebMCP、12 套多骨架主题与 Headless CMS。约 165 MB 单容器一键部署，写作、分析与改配置全部开箱即用。'}</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
              {isEn ? 'Get started' : '开始部署'} <ArrowRight size={17} />
            </Link>
            <a href="https://blog-demo.mereith.com/admin/user/login" target="_blank" rel="noopener noreferrer" className="studio-cta">
              {isEn ? 'Try the editor' : '在线试写'} <ArrowUpRight size={17} />
            </a>
          </div>
          <small>{isEn ? 'Public demo · User and password are both demo. Avoid private data. Some changes are disabled.'
            : '公开演示站的账号和密码都是 demo，部分操作受限，请勿填写隐私信息。'}</small>
        </div>
        <div className="studio-illustration"><CoverArt variant="orbit" seed={0} /></div>
      </section>

      <div className="studio-install">
        <strong><Terminal size={18} aria-hidden="true" />{isEn ? 'Install' : '安装脚本'}</strong>
        <code id="install-command">{INSTALL_CMD}</code>
        <button type="button" aria-live="polite" onClick={copyCmd}>
          {copyState === 'done' ? <Check size={16} /> : <Copy size={16} />}
          {copyState === 'done' ? (isEn ? 'Copied' : '已复制') :
            copyState === 'manual' ? (isEn ? 'Copy manually' : '请手动复制') : (isEn ? 'Copy' : '复制')}
        </button>
      </div>

      <section className="studio-section">
        <div className="studio-heading">
          <h2>{isEn ? 'From draft to published post' : '从写作到发布'}</h2>
          <div className="studio-switch">
            {stageTabs.map(tab => (
              <button key={tab.id} type="button" aria-pressed={tab.id === activeTab} onClick={() => setActiveTab(tab.id)}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <figure className="studio-preview">
          <a href={'https://' + currentStage.url} target="_blank" rel="noopener noreferrer">
            <img src={currentStage.src} alt={currentStage.label} loading="lazy" />
          </a>
          <figcaption>
            <span>{currentStage.caption}</span>
            <a href={'https://' + currentStage.url} target="_blank" rel="noopener noreferrer" className="studio-text-link">
              {isEn ? 'Open demo' : '打开演示站'} <ArrowUpRight size={16} />
            </a>
          </figcaption>
        </figure>
      </section>

      <section className="studio-section">
        <div className="studio-heading">
          <h2>{isEn ? 'Find a layout for your writing' : '为你的内容挑一套主题'}</h2>
          <div className="flex gap-4 items-center flex-wrap">
            <div className="studio-switch">
              <button type="button" aria-pressed={!themeStripDark} onClick={() => setStripMode(false)}><Sun size={16} />{isEn ? 'Light' : '亮色'}</button>
              <button type="button" aria-pressed={themeStripDark} onClick={() => setStripMode(true)}><Moon size={16} />{isEn ? 'Dark' : '暗色'}</button>
            </div>
            <Link to={prefix + '/marketplace/themes'} className="studio-text-link">
              {isEn ? 'All 12 themes' : '全部 12 套主题'} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {FEATURED_THEMES.map(theme => (
            <Link key={theme.id} to={prefix + '/marketplace/themes?preview=' + theme.id} className="studio-variant">
              <img src={'/assets/themes/' + theme.id + '-' + (themeStripDark ? 'dark' : 'light') + '.webp?v=2.3.0'}
                alt="" loading="lazy" />
              <div>{isEn ? theme.en : theme.zh} <ArrowUpRight size={17} /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="studio-section">
        <div className="studio-heading">
          <h2>{isEn ? 'What makes VanBlog AI-native' : '为什么是 AI 时代的新博客'}</h2>
          <Link to={prefix + '/features/ai-mcp'} className="studio-text-link">
            {isEn ? 'Explore Agent & MCP' : '了解 Agent 与 MCP'} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
          {specCells.map(({ icon: Icon, title, body, to }) => (
            <Link to={to} key={title} className="studio-feature">
              <Icon size={21} />
              <h3>{title}</h3>
              <p>{body}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-5 border-t border-border py-10">
        <span className="text-muted-foreground text-sm">Docker · SQLite · Built-in Agent · 50 MCP Tools · Custom MCP · GEO · linux/amd64 · linux/arm64</span>
        <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
          {isEn ? 'Read the deployment guide' : '查看部署指南'} <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  );
}
