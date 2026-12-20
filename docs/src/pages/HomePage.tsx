import { Orbit } from '../components/Orbit';
import { WritingDemo } from '../components/WritingDemo';
import { Archive, FilePenLine, MessagesSquare, Plug, BookOpen, WandSparkles, Terminal, ArrowRight, ArrowUpRight, Check, Copy, Moon, Sun } from 'lucide-react';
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
        ? 'Save your draft, then press ⌘J or Ctrl+J. Ask VanBlog Agent for three titles based on the opening paragraph.'
        : '先保存草稿，再按 ⌘J 或 Ctrl+J 打开侧栏。试着问「根据开头这段，给我三个标题，保留清晨散步的感觉」。',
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
      label: isEn ? 'Full screen' : '全屏对话',
      url: 'blog-demo.mereith.com/admin/agent',
      src: '/assets/v2/agent-fullscreen-light.webp',
      caption: isEn
        ? 'Expand the same conversation and ask which posts still need tags. Review the suggested tags before you approve a change.'
        : '切到全屏接着聊。让助手列出没加标签的文章，给出建议。看完它准备改哪几篇，再决定是否同意。',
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
      icon: WandSparkles,
      title: isEn ? 'Keep your own voice' : '改短这段，保留我的语气',
      body: isEn
        ? 'Select a paragraph and ask AI to trim it. Compare both versions line by line and decide which wording to keep.'
        : '选中一段话，在浮动工具栏里点「精简」。原文和改稿逐行对照，你决定要不要替换。',
      to: prefix + '/features/editor',
    },
    {
      icon: MessagesSquare,
      title: isEn ? 'Give old posts a second life' : '哪些旧文值得再写一篇？',
      body: isEn
        ? 'Ask VanBlog Agent for your most-read posts. Pick one and have it save a follow-up outline as a draft for you to review.'
        : '请 VanBlog Agent 列出阅读量最高的文章。选中一篇，让它把续篇提纲存为草稿。默认会先请你确认。',
      to: prefix + '/features/ai-mcp',
    },
    {
      icon: Plug,
      title: isEn ? 'Turn a commit into a draft' : '把这次代码改动写成草稿',
      body: isEn
        ? 'Connect Codex or Claude Code to your blog through MCP. Ask it to explain your changes and send the draft to VanBlog.'
        : '用 MCP 把 Codex 或 Claude Code 接到博客。让它读完代码改动，写一篇更新说明，存进 VanBlog 草稿箱。',
      to: prefix + '/features/ai-mcp',
    },
    {
      icon: FilePenLine,
      title: isEn ? 'Preview the post as you write' : '一边写，一边看排版',
      body: isEn
        ? 'Switch between Markdown and rich text. Place the homepage excerpt divider, caption a photo or add a tip with a custom title.'
        : '用 Markdown 或富文本写作。点 more 划分首页摘要，给照片写图注，给拍摄建议加上带标题的提示框。',
      to: prefix + '/features/editor',
    },
    {
      icon: BookOpen,
      title: isEn ? 'Let AI tools read public posts' : '让 AI 工具读到公开文章',
      body: isEn
        ? 'Readers can subscribe by RSS. AI tools can look up public posts in an index and read the original Markdown without the page layout.'
        : '读者可以订阅 RSS。AI 工具可以从公开目录找到文章，直接读取 Markdown 正文，省去导航和侧栏。',
      to: prefix + '/features/webmcp-geo',
    },
    {
      icon: Archive,
      title: isEn ? 'Choose your model and hosting' : '模型自己选，数据自己管',
      body: isEn
        ? 'Use a hosted model or run Ollama yourself. Keep your posts on your server and export them as Markdown whenever you like.'
        : '可以接入常用的模型服务，也可以自己运行 Ollama。博客部署在你的服务器上，文章随时能导出为 Markdown。',
      to: prefix + '/guide/backup',
    },
  ];

  return (
    <div className="studio-home">
      <WritingDemo key={prefix} isEn={isEn} />
      <section className="studio-intro">
        <div>
          <h1>{copy.headline}<br /><em>{copy.subhead}</em></h1>
          <p>{copy.description}</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
              {isEn ? 'Get started' : '安装指南'} <ArrowRight size={17} />
            </Link>
            <a aria-haspopup="dialog" href="#try-writing" className="studio-cta">
              {isEn ? 'Try an AI edit' : '试试 AI 改稿'}
            </a>
          </div>
          <small>
            <a href="https://blog-demo.mereith.com/admin/user/login" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
              {isEn ? 'View demo' : '体验后台'} <ArrowUpRight size={13} />
            </a>
            {isEn ? ' · Sign in with demo / demo. Publishing and live AI are disabled. Keep personal details out of shared drafts.'
              : ' · 账号和密码都是 demo。不能发布或调用模型。草稿由访客共享，请勿填写私人内容。'}
          </small>
        </div>
        <Orbit isEn={isEn} />
      </section>

      <section className="studio-section">
        <div className="studio-heading">
          <h2>{isEn ? 'VanBlog in action' : '和 AI 一起写博客'}</h2>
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
            <img key={activeTab} src={currentStage.src + '?v=' + __VANBLOG_VERSION__} alt={currentStage.label} loading="lazy" />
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
          <h2>{isEn ? 'What makes VanBlog AI-native?' : 'AI-Native Blog 能做什么？'}</h2>
          <Link to={prefix + '/features/ai-mcp'} className="studio-text-link">
            {isEn ? 'Set up VanBlog Agent' : '配置 VanBlog Agent'} <ArrowRight size={16} />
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

      <div className="studio-install">
        <strong><Terminal size={18} aria-hidden="true" />{isEn ? 'Script with MongoDB' : '安装脚本（含 MongoDB）'}</strong>
        <code id="install-command">{INSTALL_CMD}</code>
        <button type="button" aria-live="polite" onClick={copyCmd}>
          {copyState === 'done' ? <Check size={16} /> : <Copy size={16} />}
          {copyState === 'done' ? (isEn ? 'Copied' : '已复制') :
            copyState === 'manual' ? (isEn ? 'Copy manually' : '请手动复制') : (isEn ? 'Copy' : '复制')}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-5 border-t border-border py-10">
        <Link to={prefix + '/advanced/migrate'} className="inline-flex items-center gap-2 text-accent text-sm hover:underline">
          {isEn ? 'Already have a blog? Import your posts' : '已有博客？把文章迁入 VanBlog'} <ArrowRight size={16} />
        </Link>
        <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
          {isEn ? 'Read the deployment guide' : '查看部署指南'} <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  );
}
