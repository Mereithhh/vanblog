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
  headings: DocHeading[];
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
    '../../advanced/*.md',
    '../../faq/*.md',
    '../../reference/*.md',
    '../../en/**/*.md',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

function stripFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.+)$/);
    if (kv) {
      meta[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, '');
    }
  }
  return { meta, body: raw.slice(m[0].length) };
}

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

function extractHeadings(body: string): DocHeading[] {
  const headings: DocHeading[] = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{2,3})\s+(.+)$/);
    if (m) {
      const text = m[2].replace(/\s+#+$/, '').trim();
      headings.push({
        level: m[1].length,
        text,
        id: slugifyHeading(text),
      });
    }
  }
  return headings;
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
    headings: extractHeadings(body),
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
      { title: 'v2.0 新架构、WebMCP 与 GEO', slug: 'features/webmcp-geo' },
      { title: 'Theme Engine v2、Headless CMS 与 Hexo 桥接', slug: 'features/headless-cms-hexo' },
      { title: '快速上手与部署', slug: 'guide/get-started' },
      { title: '初始化配置', slug: 'guide/init' },
      { title: '版本升级指南', slug: 'guide/update' },
      { title: '数据备份与迁移', slug: 'guide/backup' },
      { title: '更新日志 (Changelog)', slug: 'changelog' },
    ],
  },
  {
    title: '核心特性 (v2.0)',
    items: [
      { title: 'AI 润色 & MCP Server', slug: 'features/ai-mcp' },
      { title: '官方 Agent Skill 运维包', slug: 'features/agent-skill' },
      { title: '国际化多语言 (i18n)', slug: 'features/i18n' },
      { title: 'SQLite 零依赖单容器引擎', slug: 'features/sqlite' },
      { title: '原生内置评论系统', slug: 'features/comment' },
      { title: '主题系统与自定义', slug: 'features/theme' },
      { title: '插件系统与钩子', slug: 'features/plugin' },
      { title: 'AI-Native 双模式编辑器', slug: 'features/editor' },
      { title: '内置图床与 WebP 优化', slug: 'features/image-storage' },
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
      { title: 'Quick Start & Docker Deploy', slug: 'en/guide/get-started' },
      { title: 'v2.0 Studio, WebMCP & GEO', slug: 'en/features/webmcp-geo' },
      { title: 'Theme Engine v2, Headless CMS & Hexo Bridge', slug: 'en/features/headless-cms-hexo' },
      { title: 'AI Polish & MCP Server', slug: 'en/features/ai-mcp' },
      { title: 'Official Agent Skill', slug: 'en/features/agent-skill' },
      { title: 'Internationalization (i18n)', slug: 'en/features/i18n' },
      { title: 'Changelog', slug: 'changelog' },
    ],
  },
  {
    title: 'Deep Dive (Reference)',
    items: [
      { title: 'SQLite Zero-Dep Engine', slug: 'features/sqlite' },
      { title: 'Built-in Comment System', slug: 'features/comment' },
      { title: 'Theme System', slug: 'features/theme' },
      { title: 'Plugin System', slug: 'features/plugin' },
      { title: 'Environment Variables', slug: 'reference/env' },
      { title: 'Reverse Proxy', slug: 'reference/reverse-proxy' },
    ],
  },
];
