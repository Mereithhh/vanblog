import { ArrowUpRight, BookOpen, Github, History, House, Menu, Moon, Palette, Plug, Search, Sun, Workflow } from 'lucide-react';
import { useDrawer } from './useDrawer';
import { Link, useLocation, useNavigate } from 'react-router-dom';

function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" width="28" height="28">
      <path d="M1 4H11L18 20.3333 13 32Z" fill="#3465ef" />
      <path d="M14.5 4H23.5L19 14.5ZM27 4H35L23 32H15Z" fill="currentColor" />
    </svg>
  );
}

const demo = 'https://blog-demo.mereith.com';
const github = 'https://github.com/Mereithhh/vanblog';

export function Navbar({ isEn, dark, onToggleDark, onOpenSearch }: {
  isEn: boolean;
  dark: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
}) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { ref: drawer, open: mobileOpen, show, close } = useDrawer();
  const prefix = isEn ? '/en' : '';
  const path = pathname.replace(/^\/en(?=\/|$)/, '').replace(/(?:\/index)?\.html$/, '').replace(/\/$/, '');
  const items = [
    { label: isEn ? 'Home' : '首页', to: prefix + '/', icon: House, active: !path },
    { label: 'VanBlog Agent', to: prefix + '/features/ai-mcp', icon: Workflow, active: path === '/features/ai-mcp' },
    { label: isEn ? 'Docs' : '文档', to: prefix + '/guide/get-started', icon: BookOpen,
      active: !!path && !/^\/(marketplace|changelog|features\/ai-mcp)/.test(path) },
    { label: isEn ? 'Themes' : '主题市场', to: prefix + '/marketplace/themes', icon: Palette, active: path === '/marketplace/themes' },
    { label: isEn ? 'Plugins' : '插件市场', to: prefix + '/marketplace/plugins', icon: Plug, active: path === '/marketplace/plugins' },
    { label: isEn ? 'Changelog' : '更新日志', to: '/changelog', icon: History, active: path === '/changelog' },
  ];
  const switchLocale = () => {
    const next = isEn ? (pathname.replace(/^\/en/, '') || '/') : '/en' + pathname;
    navigate(next + (path === '/advanced/migrate' ? search : ''));
  };

  return (
    <>
      <header className="studio-header">
        <Link to={prefix + '/'} className="studio-logo"><Mark />VanBlog</Link>
        <nav aria-label={isEn ? 'Main' : '主导航'} className="hidden lg:flex">
          {items.map(item => (
            <Link key={item.to} to={item.to} aria-current={item.active ? 'page' : undefined}>{item.label}</Link>
          ))}
        </nav>
        <div className="studio-actions">
          <button type="button" aria-controls="docs-menu" aria-label={isEn ? 'Menu' : '菜单'} aria-expanded={mobileOpen}
            onClick={show} className="studio-menu"><Menu /></button>
          <button type="button" data-testid="docs-search-btn" aria-label={isEn ? 'Search' : '搜索'} title="⌘K / Ctrl K" onClick={onOpenSearch}><Search /></button>
          <button type="button" data-testid="docs-locale-btn" onClick={switchLocale} title="Switch language">{isEn ? '中文' : 'EN'}</button>
          <button type="button" onClick={onToggleDark} aria-label={isEn ? 'Toggle theme' : '切换主题'}>{dark ? <Sun /> : <Moon />}</button>
          <a href={github} className="hidden lg:flex" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><Github /></a>
          <a href={demo} className="hidden xl:flex" target="_blank" rel="noopener noreferrer">{isEn ? 'Demo' : '演示站'}<ArrowUpRight /></a>
        </div>
      </header>
      <dialog ref={drawer} id="docs-menu" className="vb-drawer" aria-label={isEn ? 'Navigation' : '导航菜单'}>
        <div className="vb-drawer-head">
          <Mark /><strong>VanBlog</strong>
          <button type="button" aria-label={isEn ? 'Close menu' : '关闭菜单'} onClick={close} className="vb-drawer-close" />
        </div>
        <nav className="vb-drawer-scroll">
          {items.map(({ label, to, active, icon: Icon }) => (
            <Link key={to} to={to} aria-current={active ? 'page' : undefined} className="vb-drawer-link" onClick={close}>
              <Icon aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
        <div className="vb-drawer-foot">
          <a href={demo} target="_blank" rel="noopener noreferrer" className="vb-drawer-link" onClick={close}>{isEn ? 'Demo' : '演示站'}<ArrowUpRight /></a>
          <a href={github} target="_blank" rel="noopener noreferrer" className="vb-drawer-link" onClick={close}><Github />GitHub</a>
        </div>
      </dialog>
    </>
  );
}
