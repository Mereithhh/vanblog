import { stripFrontmatter } from './frontmatter';

export type DocLocale = 'zh' | 'en';

export interface DocHeading {
  id: string;
  text: string;
  level: number;
}

export interface DocEntry {
  slug: string; // normalized without leading/trailing slash, e.g. 'guide/get-started' or 'en/guide/get-started'
  locale: DocLocale;
  title: string;
  description: string;
  body: string;
  plainText: string;
}

export interface SidebarGroup {
  title: string;
  items: Array<{ title: string; slug: string }>;
}

const rawModules = import.meta.glob(
  [
    '../../*.md',
    '../../guide/*.md',
    '../../features/*.md',
    '../../blog/*.md',
    '../../marketplace/*.md',
    '../../advanced/*.md',
    '../../faq/*.md',
    '../../reference/*.md',
    '../../en/**/*.md',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

function resolveIncludes(body: string, fileKey: string, depth = 0): string {
  if (depth > 3) return body;
  const dir = fileKey.slice(0, fileKey.lastIndexOf('/'));
  return body.replace(/<!--\s*@include:\s*([^\s>]+)\s*-->/g, (_m, relPath: string) => {
    const cleanRel = relPath.replace(/^@\//, '').replace(/^\.\//, '');
    const candidates = [
      `${dir}/${cleanRel}`,
      `../../${cleanRel.replace(/^\.\.\//, '')}`,
      `../../guide/${cleanRel}`,
    ];
    for (const c of candidates) {
      if (rawModules[c]) {
        return resolveIncludes(stripFrontmatter(rawModules[c]).body, c, depth + 1);
      }
    }
    return '';
  });
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^\w\u4e00-\u9fff\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function normalizePathToSlug(rawKey: string): string {
  let s = rawKey.replace(/^\.\.\/\.\.\//, '').replace(/\.md$/i, '');
  if (s === 'README') return '';
  if (s.endsWith('/README')) s = s.slice(0, -'/README'.length);
  return s;
}

const DOC_MAP = new Map<string, DocEntry>();

for (const [key, raw] of Object.entries(rawModules)) {
  if (key.endsWith('.snippet.md')) continue;
  const slug = normalizePathToSlug(key);
  if (!slug || slug === 'en') continue; // Homepages are custom React pages
  const { meta, body: stripped } = stripFrontmatter(raw);
  const body = resolveIncludes(stripped, key);
  const h1Match = body.match(/^#\s+(.+)$/m);
  const title = meta.title || (h1Match ? h1Match[1].trim() : slug.split('/').pop() || 'VanBlog');
  const plainText = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const description = meta.description || plainText.slice(0, 140);
  const locale: DocLocale = slug.startsWith('en/') ? 'en' : 'zh';
  DOC_MAP.set(slug, {
    slug,
    locale,
    title,
    description,
    body,
    plainText,
  });
}

export const ALL_DOCS: DocEntry[] = Array.from(DOC_MAP.values());

export function normalizeUrlToDocSlug(pathname: string): string {
  let clean = pathname.replace(/^\/+|\/+$/g, '');
  clean = clean.replace(/^docs\//, '');
  clean = clean.replace(/\/index\.html$/i, '');
  clean = clean.replace(/\.html$/i, '');
  clean = clean.replace(/\.md$/i, '');
  if (clean.endsWith('/README')) clean = clean.slice(0, -'/README'.length);
  return clean;
}

export function findDocByPath(pathname: string): DocEntry | undefined {
  const slug = normalizeUrlToDocSlug(pathname);
  if (DOC_MAP.has(slug)) return DOC_MAP.get(slug);
  // Fallback for English pages that haven't been translated yet: serve Chinese doc gracefully
  if (slug.startsWith('en/')) {
    const zhSlug = slug.slice(3);
    if (DOC_MAP.has(zhSlug)) return DOC_MAP.get(zhSlug);
  }
  return undefined;
}

export const SIDEBAR_ZH: SidebarGroup[] = [
  {
    title: '快速开始',
    items: [
      { title: '项目介绍', slug: 'intro' },
      { title: '官方博客', slug: 'blog' },
      { title: '坐上像素列车读博客', slug: 'blog/vanblog-2-11-0' },
      { title: '把旧博客搬到 VanBlog', slug: 'blog/vanblog-2-10-0' },
      { title: '从一个主题写到第一篇文章', slug: 'blog/vanblog-2-9-0' },
      { title: '2.8.1 的阅读速度', slug: 'blog/vanblog-2-8-1' },
      { title: '用一篇游记试试新版编辑器', slug: 'blog/vanblog-2-6' },
      { title: '文章索引、订阅与 AI 工具', slug: 'features/webmcp-geo' },
      { title: '用自己的主题或 Hexo 展示文章', slug: 'features/headless-cms-hexo' },
      { title: '快速上手与部署', slug: 'guide/get-started' },
      { title: '初始化配置', slug: 'guide/init' },
      { title: '版本升级指南', slug: 'guide/update' },
      { title: '写作、协作与带图迁移', slug: 'guide/publishing' },
      { title: '从其他博客迁入', slug: 'advanced/migrate' },
      { title: '数据备份与迁移', slug: 'guide/backup' },
      { title: '更新日志 (Changelog)', slug: 'changelog' },
    ],
  },
  {
    title: '写作与管理',
    items: [
      { title: 'VanBlog Agent 写作与管理', slug: 'features/ai-mcp' },
      { title: '给 AI 安装操作指南', slug: 'features/agent-skill' },
      { title: '切换界面语言', slug: 'features/i18n' },
      { title: '选择数据库', slug: 'features/sqlite' },
      { title: '管理评论', slug: 'features/comment' },
      { title: '选择和修改主题', slug: 'features/theme' },
      { title: '使用和编写插件', slug: 'features/plugin' },
      { title: '写文章与预览', slug: 'features/editor' },
      { title: '管理和压缩图片', slug: 'features/image-storage' },
      { title: '文章与草稿管理', slug: 'features/article' },
      { title: '流水线 (Pipeline)', slug: 'features/pipeline' },
    ],
  },
  {
    title: '进阶配置',
    items: [
      { title: 'SEO & 站点地图', slug: 'advanced/seo' },
      { title: 'HTTPS 自动证书', slug: 'advanced/https' },
      { title: '反向代理与域名', slug: 'reference/reverse-proxy' },
      { title: 'API Token 与集成', slug: 'advanced/token' },
      { title: '协作者权限', slug: 'advanced/collaborator' },
      { title: '自定义页面与导航', slug: 'advanced/custom-page' },
      { title: '文章加密与隐藏', slug: 'advanced/encrypt' },
      { title: 'RSS / Atom / JSON Feed', slug: 'advanced/rss' },
      { title: 'ISR 增量渲染', slug: 'advanced/isr' },
    ],
  },
  {
    title: '参考与常见问题',
    items: [
      { title: '环境变量说明', slug: 'reference/env' },
      { title: '目录结构', slug: 'reference/dir' },
      { title: '安全说明', slug: 'reference/secure' },
      { title: '部署 FAQ', slug: 'faq/deploy' },
      { title: '升级 FAQ', slug: 'faq/update' },
      { title: '找回密码', slug: 'faq/password' },
      { title: '参与贡献', slug: 'contribution' },
    ],
  },
];

export const SIDEBAR_EN: SidebarGroup[] = [
  {
    title: 'Getting Started',
    items: [
      { title: 'Install VanBlog', slug: 'en/guide/get-started' },
      { title: 'VanBlog blog', slug: 'en/blog' },
      { title: 'Read a blog by train', slug: 'en/blog/vanblog-2-11-0' },
      { title: 'Move your blog to VanBlog', slug: 'en/blog/vanblog-2-10-0' },
      { title: 'From topic to first post', slug: 'en/blog/vanblog-2-9-0' },
      { title: 'Faster reading in 2.8.1', slug: 'en/blog/vanblog-2-8-1' },
      { title: 'Writing a photo essay', slug: 'en/blog/vanblog-2-6' },
      { title: 'Write and preview posts', slug: 'en/features/editor' },
      { title: 'Update VanBlog', slug: 'en/guide/update' },
      { title: 'Publishing and migration', slug: 'en/guide/publishing' },
      { title: 'Import from another blog', slug: 'en/advanced/migrate' },
      { title: 'Back up your blog', slug: 'en/guide/backup' },
      { title: 'Public articles, feeds and AI tools', slug: 'en/features/webmcp-geo' },
      { title: 'Custom themes and Hexo', slug: 'en/features/headless-cms-hexo' },
      { title: 'Write and manage with VanBlog Agent', slug: 'en/features/ai-mcp' },
      { title: 'Guides for AI assistants', slug: 'en/features/agent-skill' },
      { title: 'Choose a language', slug: 'en/features/i18n' },
      { title: 'Changelog', slug: 'changelog' },
    ],
  },
  {
    title: 'Reference in Chinese',
    items: [
      { title: 'SQLite database', slug: 'features/sqlite' },
      { title: 'Built-in Comment System', slug: 'features/comment' },
      { title: 'Theme System', slug: 'features/theme' },
      { title: 'Plugin System', slug: 'features/plugin' },
      { title: 'Environment Variables', slug: 'reference/env' },
      { title: 'Reverse Proxy', slug: 'reference/reverse-proxy' },
    ],
  },
];
