import { CoverArt } from '../../../packages/website/components/ThemeLayouts/CoverArt';
import { Archive, Braces, FilePenLine, Rss, RefreshCw, WandSparkles, Terminal, ArrowRight, ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState<'agent-split' | 'agent-full' | 'mcp' | 'ota' | 'storefront' | 'dashboard'>('agent-split');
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
      id: 'agent-split' as const,
      label: isEn ? 'Split Agent (⌘J)' : '分栏 Agent (⌘J)',
      url: 'blog-demo.mereith.com/admin/editor',
      src: '/assets/v2/agent-split-editor-light.webp',
      caption: isEn
        ? 'Side-by-side non-blocking Agent beside the Dual-Mode Editor — drag the divider to resize, zero backdrop dimming, auto-aware of the active post.'
        : '无遮罩并排分栏 Agent：左侧编辑文章、右侧拖拽调宽对话，自动感知当前文章上下文，零遮挡同步操作。',
    },
    {
      id: 'agent-full' as const,
      label: isEn ? 'Full-Screen Agent' : '全屏 Agent',
      url: 'blog-demo.mereith.com/admin/agent',
      src: '/assets/v2/agent-fullscreen-light.webp',
      caption: isEn
        ? 'Dedicated /admin/agent Studio with Skills rail, 50 native tools + external MCP status, reasoning traces, and one-click Approve/Reject write cards.'
        : '独立全屏工作台 /admin/agent：左侧常驻 Skills 与 50 工具/外部 MCP 状态，写操作默认弹审批卡核对 JSON 参数后放行。',
    },
    {
      id: 'mcp' as const,
      label: isEn ? 'Custom MCP' : '外接 MCP',
      url: 'blog-demo.mereith.com/admin/site/setting?tab=ai',
      src: '/assets/v2/admin-ai-mcp-settings-light.webp',
      caption: isEn
        ? 'One-click presets for DeepSeek, OpenAI, Anthropic, and Ollama — attach any Streamable HTTP MCP server with live tool discovery.'
        : '内置 DeepSeek / OpenAI / Anthropic / Ollama 快捷预设，支持接入任意 Streamable HTTP MCP Server 并一键测试发现工具。',
    },
    {
      id: 'ota' as const,
      label: isEn ? 'Signed OTA' : '签名热更新',
      url: 'blog-demo.mereith.com/admin/site/setting?tab=advance',
      src: '/assets/v2/admin-ota-update-light.webp',
      caption: isEn
        ? 'Ed25519-signed dual-region (China + Global) hot updates in ~5s with 30s health-check auto-rollback — no SSH container rebuilds.'
        : 'Ed25519 签名国内外双线一键热更新：5 秒平滑热切、30 秒健康检查异常自动回滚，零软链兼容 NAS 与边缘设备。',
    },
    {
      id: 'storefront' as const,
      label: isEn ? 'Blog' : '博客前台',
      url: 'blog-demo.mereith.com',
      src: '/assets/themes/vanblog-v2-' + mode + '.webp?v=2.3.0',
      caption: isEn ? 'New blogs start with Studio 2.0. Upgrades keep your existing theme.' : '新站默认启用 Studio 2.0 骨架，老站升级完整保留当前主题。',
    },
    {
      id: 'dashboard' as const,
      label: isEn ? 'Dashboard' : '数据概览',
      url: 'blog-demo.mereith.com/admin/welcome',
      src: '/assets/v2/admin-dashboard-' + mode + '.webp',
      caption: isEn ? 'Track PV/UV trends, continue drafts, and moderate native comments in one place.' : '一站式查看 PV/UV 趋势、继续写作草稿与审核原生评论。',
    },
  ];

  const currentStage = stageTabs.find((s) => s.id === activeTab) || stageTabs[0];

  const specCells = [
    {
      icon: WandSparkles,
      title: isEn ? 'Full-Screen & Resizable Split Agent (⌘J)' : '全屏 & 无遮罩分栏 Agent（⌘J）',
      body: isEn
        ? 'Dedicated /admin/agent Studio plus a non-blocking, drag-to-resize split pane beside your editor and posts (sharing one live session). Runs 50 native tools + custom HTTP MCP servers with write approval cards.'
        : '独立全屏工作台 + 桌面端无遮罩可拖拽分栏（共享同一实时会话）：直连 50 原生工具与外接自定义 MCP，只读自动执行，写操作弹审批卡逐项确认。',
      to: `${prefix}/features/ai-mcp`,
    },
    {
      icon: RefreshCw,
      title: isEn ? 'Signed Dual-Region OTA Hot Updates' : 'Ed25519 签名双线一键热更新',
      body: isEn
        ? 'Upgrade minor versions from Admin in ~5 seconds without SSH: races China & Global mirrors, verifies Ed25519 + SHA256, auto-rolls back within 30s on failure, and runs symlink-free on NAS & edge devices.'
        : '常规更新告别 SSH 重建容器：并发探测国内镜像与 GitHub Releases，Ed25519 验签 + 30 秒健康检查异常自动回滚，零软链兼容群晖/威联通 NAS 与树莓派。',
      to: `${prefix}/guide/update`,
    },
    {
      icon: Rss,
      title: isEn ? 'GEO & AI-search native' : 'GEO 与 AI 检索原生友好',
      body: isEn
        ? 'Ship /llms.txt, /llms-full.txt, /post/:slug.md, Accept: text/markdown, SSR JSON-LD, JSON Feed, and AI crawler robots.txt presets out of the box.'
        : '开箱提供 /llms.txt、/llms-full.txt、文章 .md 直出、SSR JSON-LD、JSON Feed 与 AI 爬虫预设，让搜索引擎和大模型精准引用你的内容。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      icon: Braces,
      title: isEn ? 'MCP, WebMCP & Agent Skills' : '外部 AI 生态：MCP + WebMCP + Skills',
      body: isEn
        ? 'Expose /api/mcp (50 tools) and browser WebMCP (12 tools), plus npx skills add Mereithhh/vanblog so Claude Code, Cursor, or Codex can operate your blog natively.'
        : '原生暴露服务端 /api/mcp（50 工具）、浏览器 WebMCP（12 工具）与官方 Agent Skill，方便 Claude Code / Cursor / Codex 无缝接管写作与运维。',
      to: `${prefix}/features/agent-skill`,
    },
    {
      icon: FilePenLine,
      title: isEn ? 'Dual-Mode Editor & 12 Themes / Headless' : '双模式编辑器 · 12 主题 · Headless CMS',
      body: isEn
        ? 'Lossless CodeMirror 6 ↔ TipTap switching with Inline AI diffs, 12 trilingual themes across 7 layout shells (.vbtheme.json), 12 plugins, and @vanblog/hexo-bridge.'
        : 'CodeMirror 6 ↔ TipTap 无损互切与划词 Diff 润色，12 套多骨架三语主题（.vbtheme.json 导入导出）、12 款插件与纯 Headless CMS / Hexo 桥接。',
      to: `${prefix}/features/editor`,
    },
    {
      icon: Archive,
      title: isEn ? 'One container (~165 MiB), zero lock-in' : '约 165 MiB 单容器，数据完全归你',
      body: isEn
        ? 'Built-in SQLite (100% MongoDB compatible), native comments with forbidden-word filters, S3/R2/WebP image hosting with lightbox pagination, and automatic HTTPS.'
        : '单容器内置 SQLite（无缝兼容既有 MongoDB）、原生评论防垃圾、S3/R2/WebP 分页灯箱图床和自动 HTTPS，所有数据稳稳留在自己服务器上。',
      to: `${prefix}/features/sqlite`,
    },
  ];

  return (
    <div className="studio-home">
      <section className="studio-intro">
        <div>
          <Link to="/changelog" className="studio-release">
            VanBlog 2.5.0 <span>·</span> {isEn ? 'What’s new' : '更新日志'} <ArrowRight size={15} />
          </Link>
          <h1>{isEn ? <>An AI-native blog.<br /><em>Built for the AI era.</em></> :
            <>AI 时代的新博客，<br /><em>跑在自己的服务器上。</em></>}</h1>
          <p>{isEn
            ? 'Full-screen + non-blocking resizable split-pane Agent (⌘J · 50 tools + custom MCP), Ed25519-signed dual-region OTA hot updates, full-stack GEO, and 12 multi-shell themes — all in one ~165 MiB SQLite container.'
            : '内置全屏 & 无遮罩可拖拽分栏 Agent（⌘J · 50 原生工具 + 外接自定义 MCP）、Ed25519 签名双线一键热更新、全栈 GEO 与 12 套多骨架主题。约 165 MiB 单容器开箱即用。'}</p>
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
          <h2>{isEn ? 'Built-in Agent, MCP & Hot Updates in Action' : 'Agent、外接 MCP 与热更新实景体验'}</h2>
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
        <span className="text-muted-foreground text-sm">Docker · SQLite · Full-Screen &amp; Split Agent · 50 MCP Tools · Custom MCP · Signed OTA · GEO · amd64 / arm64</span>
        <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
          {isEn ? 'Read the deployment guide' : '查看部署指南'} <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  );
}
