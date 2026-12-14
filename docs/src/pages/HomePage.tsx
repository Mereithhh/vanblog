import { CoverArt } from '../../../packages/website/components/ThemeLayouts/CoverArt';
import { Archive, Palette, FilePenLine, Image, RefreshCw, WandSparkles, Terminal, ArrowRight, ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
import { homepage } from '../lib/siteCopy';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const INSTALL_CMD =
  'curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh';

const FEATURED_THEMES = [
  { id: 'vanblog-v2', zh: 'Studio', en: 'Studio' },
  { id: 'fluid-glass', zh: '流光毛玻璃', en: 'Fluid Glass' },
  { id: 'research-folio', zh: '学术主页', en: 'Research Folio' },
  { id: 'terminal-cyber', zh: '终端极客', en: 'Terminal Cyber' },
];

export function HomePage({ isEn, dark }: { isEn: boolean; dark: boolean }) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'manual'>('idle');
  const [activeTab, setActiveTab] = useState<'editor' | 'agent-split' | 'agent-full' | 'mcp' | 'ota' | 'storefront' | 'dashboard'>('agent-split');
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
  const copy = homepage[isEn ? 'en' : 'zh'];
  const stageTabs = [
    {
      id: 'agent-split' as const,
      label: isEn ? 'Write with AI' : '边写边问',
      url: 'blog-demo.mereith.com/admin/editor',
      src: '/assets/v2/agent-split-editor-light.webp',
      caption: isEn
        ? 'Press ⌘J or Ctrl+J to ask for headings while you write. Drag the divider to give your draft more room.'
        : '写到一半没思路？按 ⌘J 或 Ctrl+J 打开侧栏，请 AI 给当前文章提几个小标题。拖动分隔线，给正文多留一点空间。',
    },
    {
      id: 'editor' as const,
      label: isEn ? 'Editor' : '文章编辑',
      url: 'blog-demo.mereith.com/admin/editor',
      src: '/assets/v2/admin-editor-' + mode + '.webp',
      caption: isEn
        ? 'Place the excerpt divider with one click, add a titled tip and see the result beside your draft.'
        : '点「more」决定首页摘要写到哪儿。选中文字加上带标题的提示框，右边就能看到效果。',
    },
    {
      id: 'agent-full' as const,
      label: isEn ? 'AI assistant' : 'AI 助手',
      url: 'blog-demo.mereith.com/admin/agent',
      src: '/assets/v2/agent-fullscreen-light.webp',
      caption: isEn
        ? 'Continue the conversation in a larger window. Ask the assistant to find an old post or organize drafts. By default, it asks before making changes.'
        : '在大窗口里接着聊。可以请助手找篇旧文、整理草稿。默认情况下，它要改动内容会先问你。',
    },
    {
      id: 'mcp' as const,
      label: isEn ? 'Connect AI' : '连接 AI',
      url: 'blog-demo.mereith.com/admin/site/setting?tab=ai',
      src: '/assets/v2/admin-ai-mcp-settings-light.webp',
      caption: isEn
        ? 'Choose an AI service, enter your connection details and test the connection. You can also use your own Ollama server.'
        : '选择你用的 AI 服务，填好连接信息后点测试。也可以接入自己的 Ollama 服务。',
    },
    {
      id: 'ota' as const,
      label: isEn ? 'Updates' : '版本更新',
      url: 'blog-demo.mereith.com/admin/site/setting?tab=advance#ota',
      src: '/assets/v2/admin-ota-update-light.webp',
      caption: isEn
        ? 'Check for updates first. If you can install from the dashboard, save your drafts before the blog restarts. Otherwise, follow the Docker update guide.'
        : '先点「检查更新」。如果出现安装按钮，保存草稿后再点它，博客会短暂重启。需要更新 Docker 镜像时，后台会提示你。',
    },
    {
      id: 'storefront' as const,
      label: isEn ? 'Blog' : '博客前台',
      url: 'blog-demo.mereith.com',
      src: mode === 'dark' ? '/assets/themes/vanblog-v2-dark.webp' : '/assets/v2/article-reader-light.webp',
      caption: isEn
        ? 'New blogs start with Studio. Updating an existing blog keeps the theme you picked.'
        : '新博客使用 Studio 主题。已经搭好的博客，升级后仍用你选的主题。',
    },
    {
      id: 'dashboard' as const,
      label: isEn ? 'Dashboard' : '访问统计',
      url: 'blog-demo.mereith.com/admin/welcome',
      src: '/assets/v2/admin-dashboard-' + mode + '.webp',
      caption: isEn
        ? 'See today’s visits, pick up a draft or review comments. This preview uses sample data.'
        : '看看今天有多少人来读文章，接着写上次的草稿，或打开待审核的评论。图中为示例数据。',
    },
  ];

  const currentStage = stageTabs.find((s) => s.id === activeTab) || stageTabs[0];

  const specCells = [
    {
      icon: FilePenLine,
      title: isEn ? 'Preview as you write' : '写文章，随时看排版',
      body: isEn
        ? 'Use the formatting toolbar or write Markdown. Preview code, tables, equations and diagrams as you go.'
        : '喜欢用工具栏排版，或习惯写 Markdown，都可以。写教程时，代码、表格、公式和流程图都能预览。',
      to: prefix + '/features/editor',
    },
    {
      icon: WandSparkles,
      title: isEn ? 'Get a second opinion' : '让 AI 帮你改一段',
      body: isEn
        ? 'Connect an AI service and select a paragraph to shorten. Compare the suggestion with your original before you accept it.'
        : '接入自己的 AI 服务，选中一段拗口的话，请它改得简短些。对照原文看完改动，再决定要不要用。',
      to: prefix + '/features/ai-mcp',
    },
    {
      icon: Palette,
      title: isEn ? 'Choose a theme' : '给博客换个样子',
      body: isEn
        ? 'Browse 12 themes. Try a magazine layout for essays or give papers and projects a place on your homepage.'
        : '从 12 套主题里挑一个。写长文可以试试杂志排版，整理研究成果可以把论文和项目放上首页。',
      to: prefix + '/marketplace/themes',
    },
    {
      icon: Image,
      title: isEn ? 'Manage photos and comments' : '管好照片和评论',
      body: isEn
        ? 'Find an image by name, open it full size and copy its link. Review and reply to comments from the same dashboard.'
        : '按文件名找图，点开大图确认后复制链接。读者留言可以直接在后台审核和回复。',
      to: prefix + '/guide/get-started',
    },
    {
      icon: Archive,
      title: isEn ? 'Keep a copy of your work' : '把文章带走',
      body: isEn
        ? 'Export posts as Markdown files. Before moving servers, back up your site settings and images as well.'
        : '随时把文章导出为 Markdown 文件。搬家前再备份站点设置和图片，方便在新服务器上恢复。',
      to: prefix + '/guide/backup',
    },
    {
      icon: RefreshCw,
      title: isEn ? 'Check for updates' : '在后台检查更新',
      body: isEn
        ? 'Install compatible updates from the dashboard. The blog restarts briefly. If you need a new Docker image, the dashboard tells you.'
        : '能直接安装的版本，在后台点一下就能更新。安装时博客会短暂重启。需要换 Docker 镜像时，后台会提醒你。',
      to: prefix + '/guide/update',
    },
  ];

  return (
    <div className="studio-home">
      <section className="studio-intro">
        <div>
          <Link to={prefix + '/blog/vanblog-2-6'} className="studio-release">
            VanBlog {__VANBLOG_VERSION__} <span>·</span> {isEn ? 'What’s new' : '新版编辑器'} <ArrowRight size={15} />
          </Link>
          <h1>{isEn ? <>Your blog,<br /><em>on your server.</em></> :
            <>写自己的博客，<br /><em>用自己的服务器。</em></>}</h1>
          <p>{copy.description}</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
              {isEn ? 'Get started' : '安装指南'} <ArrowRight size={17} />
            </Link>
            <a href="https://blog-demo.mereith.com/admin/user/login" target="_blank" rel="noopener noreferrer" className="studio-cta">
              {isEn ? 'View demo' : '体验后台'} <ArrowUpRight size={17} />
            </a>
          </div>
          <small>{isEn ? 'Use demo for both username and password. Some actions are disabled. Keep private data off the demo site.'
            : '演示站的账号和密码都是 demo。部分功能受限，请勿输入私人信息。'}</small>
        </div>
        <div className="studio-illustration"><CoverArt variant="orbit" seed={0} /></div>
      </section>

      <div className="studio-install">
        <strong><Terminal size={18} aria-hidden="true" />{isEn ? 'Script with MongoDB' : '安装脚本（含 MongoDB）'}</strong>
        <code id="install-command">{INSTALL_CMD}</code>
        <button type="button" aria-live="polite" onClick={copyCmd}>
          {copyState === 'done' ? <Check size={16} /> : <Copy size={16} />}
          {copyState === 'done' ? (isEn ? 'Copied' : '已复制') :
            copyState === 'manual' ? (isEn ? 'Copy manually' : '请手动复制') : (isEn ? 'Copy' : '复制')}
        </button>
      </div>

      <section className="studio-section">
        <div className="studio-heading">
          <h2>{isEn ? 'Take a look inside' : '看看日常怎么用'}</h2>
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
            <img src={currentStage.src + '?v=' + __VANBLOG_VERSION__} alt={currentStage.label} loading="lazy" />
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
              <img src={'/assets/themes/' + theme.id + '-' + (themeStripDark ? 'dark' : 'light') + '.webp?v=' + __VANBLOG_VERSION__}
                alt="" loading="lazy" />
              <div>{isEn ? theme.en : theme.zh} <ArrowUpRight size={17} /></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="studio-section">
        <div className="studio-heading">
          <h2>{isEn ? 'From first draft to a new look' : '从动笔到发布'}</h2>
          <Link to={prefix + '/features/ai-mcp'} className="studio-text-link">
            {isEn ? 'Meet the AI assistant' : '了解 AI 助手'} <ArrowRight size={16} />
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
        <span className="text-muted-foreground text-sm">{isEn ? 'Ready to publish your first post?' : '准备好写第一篇文章了吗？'}</span>
        <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
          {isEn ? 'Read the deployment guide' : '查看部署指南'} <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  );
}
