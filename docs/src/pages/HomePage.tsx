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
      icon: History,
      title: isEn ? 'Pick up a draft' : '接着写上次的草稿',
      body: isEn ? 'Open a draft from the dashboard. Use revision history to recover a paragraph you cut.' : '从工作台打开草稿。上次删掉的段落，可以在历史版本里找回来。',
      to: `${prefix}/features/editor`,
    },
    {
      icon: FilePenLine,
      title: isEn ? 'Check a tutorial before publishing' : '先看看读者会看到什么',
      body: isEn ? 'Preview code, equations and diagrams. Switch between Markdown and rich text as you write.' : '边写边看代码、公式和流程图的排版。习惯用鼠标排版时，可以切到富文本。',
      to: `${prefix}/features/editor`,
    },
    {
      icon: WandSparkles,
      title: isEn ? 'Review AI suggestions line by line' : '逐行检查 AI 改动',
      body: isEn ? 'Connect a model, select a passage and compare the proposed edits with the original before saving.' : '接入自己的模型，选中一段话让它精简或纠错。对比原文后，再决定是否采用。',
      to: `${prefix}/features/ai-mcp`,
    },
    {
      icon: Rss,
      title: isEn ? 'Share public posts with other tools' : '让其他工具读取公开文章',
      body: isEn ? 'Readers can subscribe by RSS. Tools can fetch a Markdown version of a public post by adding .md to its URL.' : '读者可以订阅 RSS。给公开文章的地址加上 .md，其他工具就能获取 Markdown 原文。',
      to: `${prefix}/features/webmcp-geo`,
    },
    {
      icon: Archive,
      title: isEn ? 'Keep your data on your server' : '自己保管文章、评论和图片',
      body: isEn ? 'SQLite stores posts and comments in one file. Keep uploads on disk or use S3-compatible storage.' : 'SQLite 把文章和评论保存在一个数据库文件里。图片可以放在本机，也可以放到 S3 兼容的对象存储。',
      to: `${prefix}/features/sqlite`,
    },
    {
      icon: Braces,
      title: isEn ? 'Keep your Hexo theme' : '继续使用喜欢的 Hexo 主题',
      body: isEn ? 'Write in VanBlog and pull published posts into Hexo. A webhook can trigger a site rebuild after each change.' : '在 VanBlog 写作，把公开文章同步到 Hexo。发布后可以用 Webhook 通知站点重新构建。',
      to: `${prefix}/features/headless-cms-hexo`,
    },
  ];

  return (
    <div className="studio-home">
      <section className="studio-intro">
        <div>
          <Link to="/changelog" className="studio-release">
            VanBlog 2.3.0 <span>·</span> {isEn ? 'What’s new' : '更新日志'} <ArrowRight size={15} />
          </Link>
          <h1>{isEn ? <>Your own blog.<br /><em>Your own server.</em></> :
            <>写自己的博客，<br /><em>用自己的服务器。</em></>}</h1>
          <p>{isEn
            ? 'Run VanBlog in one Docker container. Write, share photos and reply to comments from your browser. SQLite is built in.'
            : '一个 Docker 容器就能启动。打开浏览器，写文章、发照片、回复评论。文章和评论都保存在自己的服务器上。'}</p>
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
          <h2>{isEn ? 'Inside VanBlog' : '写作与站点管理'}</h2>
          <Link to={prefix + '/marketplace/plugins'} className="studio-text-link">
            {isEn ? 'Browse plugins' : '浏览插件'} <ArrowRight size={16} />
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
        <span className="text-muted-foreground text-sm">Docker · SQLite · linux/amd64 · linux/arm64</span>
        <Link to={prefix + '/guide/get-started'} className="studio-cta primary">
          {isEn ? 'Read the deployment guide' : '查看部署指南'} <ArrowRight size={17} />
        </Link>
      </div>
    </div>
  );
}
