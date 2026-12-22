import { MOTION_EDITIONS, motionThemes } from './motion.themes';
import { createHash } from 'node:crypto';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ThemeDocument } from 'src/scheme/theme.schema';
import { ISRProvider } from '../isr/isr.provider';

export interface ThemeLayoutBlueprint {
  shell: 'classic' | 'studio' | 'fluid' | 'next-rail' | 'cactus' | 'bento' | 'academic' | 'motion' | 'gallery';
  header?: string;
  heroGradient?: string;
  heroDarkGradient?: string;
  heroTagline?: string;
  cardColumns?: 1 | 2 | 3;
  authorSidebar?: boolean;
  railBg?: string;
  terminalPrompt?: boolean;
  brutalist?: boolean;
}

export const THEME_LAYOUT_BLUEPRINTS: Record<string, ThemeLayoutBlueprint> = {
  ...Object.fromEntries(MOTION_EDITIONS.map(({ id, header }) => [id, { shell: 'motion' as const, header }])),
  default: { shell: 'classic', header: 'classic', cardColumns: 1 },
  'vanblog-v2': { shell: 'studio', header: 'studio', cardColumns: 1, authorSidebar: true },
  'editorial-serif': { shell: 'next-rail', header: 'folio', railBg: '#2b241f', cardColumns: 1 },
  'minimal-mono': { shell: 'cactus', header: 'line', terminalPrompt: false, cardColumns: 1 },
  'midnight-ocean': {
    shell: 'fluid', header: 'tide',
    heroGradient: 'linear-gradient(135deg, #061428 0%, #0d2b52 55%, #164e63 100%)',
    heroDarkGradient: 'linear-gradient(135deg, #030a14 0%, #091d38 55%, #0e3447 100%)',
    cardColumns: 2,
  },
  'swiss-brutalist': { shell: 'bento', header: 'poster', brutalist: true, cardColumns: 3 },
  'atelier-bento': { shell: 'bento', header: 'workshop', brutalist: false, cardColumns: 3 },
  'next-scholar': { shell: 'next-rail', header: 'sidebar', railBg: '#18181b', cardColumns: 1 },
  'fluid-glass': {
    shell: 'fluid', header: 'glass',
    heroGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 48%, #0284c7 100%)',
    heroDarkGradient: 'linear-gradient(135deg, #090d16 0%, #172554 50%, #0c4a6e 100%)',
    cardColumns: 2,
  },
  'terminal-cyber': { shell: 'cactus', header: 'terminal', terminalPrompt: true, cardColumns: 1 },
  'nordic-calm': { shell: 'studio', header: 'glacier', cardColumns: 1 },
  'photo-journal': { shell: 'gallery', header: 'gallery', cardColumns: 1 },
  'research-folio': { shell: 'academic', header: 'academic', cardColumns: 1 },
};

export interface BuiltinThemeSeed {
  themeId: string;
  name: string;
  version: string;
  author: string;
  description: string;
  active: boolean;
  builtin: boolean;
  manifest: Record<string, any>;
  config: Record<string, any>;
  customCss: string;
  customHead: string;
  customScript: string;
}

const SHARED_CONFIG_SCHEMA = [
  {
    key: 'centeredLayout',
    label: '居中单栏布局',
    labelEn: 'Centered Single-Column Layout',
    labelTw: '置中單欄佈局',
    type: 'boolean',
    default: false,
  },
  {
    key: 'codeTheme',
    label: '代码块高亮风格',
    labelEn: 'Code Block Theme',
    labelTw: '程式碼高亮風格',
    type: 'select',
    options: ['default', 'github', 'atom-one-dark', 'tokyo-night'],
    default: 'default',
  },
  {
    key: 'fontFamily',
    label: '自定义正文字体',
    labelEn: 'Custom Body Font',
    labelTw: '自訂正文字體',
    type: 'string',
    default: '',
  },
  {
    key: 'accentColor',
    label: '主题强调色',
    labelEn: 'Accent Color',
    labelTw: '主題強調色',
    type: 'string',
    default: '',
  },
];

// Keep the original blueprints for installed sites and their exported packages.
export const THEME_SEEDS: BuiltinThemeSeed[] = [
  {
    themeId: 'default',
    name: 'VanBlog 经典主题',
    version: '2.0.0',
    author: 'Mereith',
    description: '文章按时间排列，侧栏展示作者信息和分类。',
    active: false,
    builtin: true,
    manifest: {
      category: 'classic',
      inspiration: 'VanBlog Classic',
      tags: ['classic', 'fast', 'i18n'],
      previewColor: '#2563eb',
      previewBg: '#f4f4f4',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: 'VanBlog 经典主题',
          description: '文章按时间排列，侧栏展示作者信息和分类。',
        },
        en: {
          name: 'VanBlog Classic',
          description:
            'A chronological list of posts with the author profile and categories in a sidebar.',
        },
        'zh-TW': {
          name: 'VanBlog 經典主題',
          description: '文章按時間排列，側欄顯示作者資訊和分類。',
        },
      },
      configSchema: [
        ...SHARED_CONFIG_SCHEMA,
        {
          key: 'rendererUrl',
          label: '外部自定义前端渲染器地址（可选）',
          labelEn: 'External Custom Frontend Renderer URL (Optional)',
          labelTw: '外部自訂前端渲染器網址（選填）',
          type: 'string',
          default: '',
        },
      ],
    },
    config: {
      centeredLayout: false,
      codeTheme: 'default',
      fontFamily: '',
      accentColor: '',
      rendererUrl: '',
    },
    customCss: '',
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'vanblog-v2',
    name: 'VanBlog Studio',
    version: '2.1.0',
    author: 'Mereith',
    description: '文章单列排列，标题居中，桌面端右侧显示作者资料。只展示你设置的封面。',
    active: true,
    builtin: true,
    manifest: {
      category: 'modern',
      inspiration: 'VanBlog 0.54.0 · Studio',
      tags: ['v2-flagship', 'modern', 'i18n', 'minimal'],
      previewColor: '#18181b',
      previewBg: '#f2f5f9',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: 'VanBlog Studio',
          description: '文章单列排列，标题居中，桌面端右侧显示作者资料。只展示你设置的封面。',
        },
        en: {
          name: 'VanBlog Studio',
          description: 'A single column of posts with centered titles and an author sidebar on desktop. Only covers you choose appear.',
        },
        'zh-TW': {
          name: 'VanBlog Studio',
          description: '文章單欄排列，標題置中，桌面版右側顯示作者資料。只顯示你設定的封面。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'tokyo-night',
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", "Noto Sans SC", sans-serif',
      accentColor: '#2563eb',
    },
    customCss: `html:not(.dark) body { background-color: #f2f5f9; color: #202b3c; }
html:not(.dark) #nav { backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%); background-color: rgba(255, 255, 255, 0.82) !important; border-bottom: 1px solid #e2e7ee !important; box-shadow: none !important; }
html:not(.dark) body .post-card, html:not(.dark) body .card-shadow { background-color: #ffffff !important; border: 1px solid #e2e7ee !important; border-radius: 12px !important; box-shadow: 0 2px 6px rgba(32, 43, 60, 0.055) !important; transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease; }
html:not(.dark) body .post-card:not([data-post-type="article"] > .post-card):hover { border-color: #d4d4d8 !important; box-shadow: 0 8px 24px rgba(9, 9, 11, 0.05) !important; }
html.dark body { background-color: #10141b; color: #fafafa; }
html.dark #nav { backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%); background-color: rgba(9, 9, 11, 0.82) !important; border-bottom: 1px solid #2c3441 !important; box-shadow: none !important; }
html.dark .post-card, html.dark .card-shadow { background-color: #191e27 !important; border: 1px solid #2c3441 !important; border-radius: 12px !important; box-shadow: none !important; }
html.dark .post-card:not([data-post-type="article"] > .post-card):hover { border-color: #3f3f46 !important; }
.post-card h1, .post-card h2 { letter-spacing: 0; font-weight: 600; }
.markdown-body { line-height: 1.85; font-size: 1rem; }
.markdown-body pre { border-radius: 10px !important; border: 1px solid rgba(148, 163, 184, 0.2); }
.markdown-body blockquote { border-left: 3px solid var(--vanblog-accent, #2563eb); border-radius: 0 8px 8px 0; background: rgba(37, 99, 235, 0.04); padding: 0.65rem 1rem; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'editorial-serif',
    name: '书卷阅读 (Editorial)',
    version: '1.1.1',
    author: 'Mereith',
    description: '暖色纸面、衬线标题和更长的摘要，适合随笔和深度长文。',
    active: false,
    builtin: true,
    manifest: {
      category: 'editorial',
      inspiration: 'open-design Editorial / Claude',
      tags: ['serif', 'warm-paper', 'longform'],
      previewColor: '#c96442',
      previewBg: '#faf7f2',
      previewCard: '#fffdf9',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '书卷阅读 (Editorial)',
          description: '暖色纸面、衬线标题和更长的摘要，适合随笔和深度长文。',
        },
        en: {
          name: 'Editorial Serif',
          description: 'A warm page, serif type and longer excerpts for essays and long reads.',
        },
        'zh-TW': {
          name: '書卷閱讀 (Editorial)',
          description: '暖色紙面、襯線標題和較長的摘要，適合隨筆與長文。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'github',
      fontFamily: '"Noto Serif SC", Georgia, "Times New Roman", serif',
      accentColor: '#c96442',
    },
    customCss: `html:not(.dark) body { background-color: #faf7f2; color: #2b2623; }
html:not(.dark) #nav { background-color: rgba(255, 253, 249, 0.92) !important; border-bottom: 1px solid #e7e0d3; }
html:not(.dark) body .post-card, html:not(.dark) body .card-shadow { background-color: #fffdf9 !important; box-shadow: 0 1px 3px rgba(60, 42, 24, 0.06) !important; border: 1px solid #ece5d8; border-radius: 6px; }
html.dark body { background-color: #191715; }
html.dark .post-card, html.dark #toc-container { background-color: #24201d; }
html.dark .post-card { border: 1px solid #2e2925; border-radius: 6px; }
.markdown-body { font-family: "Noto Serif SC", Georgia, "Times New Roman", serif; line-height: 1.9; letter-spacing: 0.01em; }
.markdown-body blockquote { border-left: 3px solid var(--vanblog-accent, #c96442); background: rgba(201, 100, 66, 0.05); padding: 0.6rem 1rem; border-radius: 0 4px 4px 0; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'minimal-mono',
    name: '极简主义 (Minimal)',
    version: '1.1.1',
    author: 'Mereith',
    description: '按日期浏览文章。单栏黑白排版，省去封面和侧栏。',
    active: false,
    builtin: true,
    manifest: {
      category: 'minimal',
      inspiration: 'open-design Minimal',
      tags: ['minimal', 'monochrome', 'single-column'],
      previewColor: '#111827',
      previewBg: '#ffffff',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '极简主义 (Minimal)',
          description: '按日期浏览文章。单栏黑白排版，省去封面和侧栏。',
        },
        en: {
          name: 'Minimal Mono',
          description: 'Browse by date in a single monochrome column without covers or sidebars.',
        },
        'zh-TW': {
          name: '極簡主義 (Minimal)',
          description: '按日期瀏覽文章。單欄黑白排版，省去封面與側欄。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: true,
      codeTheme: 'default',
      fontFamily: '',
      accentColor: '#111827',
    },
    customCss: `html:not(.dark) body { background-color: #ffffff; }
html.dark body { background-color: #17181b; }
.card-shadow, .dark\\:card-shadow-dark { box-shadow: none !important; border: 1px solid rgba(128, 128, 128, 0.16); border-radius: 4px; }
#nav { box-shadow: none !important; border-bottom: 1px solid rgba(128, 128, 128, 0.16); }
.markdown-body { line-height: 1.85; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'midnight-ocean',
    name: '深海夜色 (Midnight Ocean)',
    version: '1.1.1',
    author: 'Mereith',
    description: '月光海面和蓝色章节标记，夜间阅读时可切换到深蓝底色。',
    active: false,
    builtin: true,
    manifest: {
      category: 'modern',
      inspiration: 'Midnight Ocean',
      tags: ['dark-first', 'ocean', 'developer'],
      previewColor: '#0284c7',
      previewBg: '#0b1120',
      previewCard: '#111827',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '深海夜色 (Midnight Ocean)',
          description: '月光海面和蓝色章节标记，夜间阅读时可切换到深蓝底色。',
        },
        en: {
          name: 'Midnight Ocean',
          description: 'A moonlit seascape and blue markers with a deep navy night mode.',
        },
        'zh-TW': {
          name: '深海夜色 (Midnight Ocean)',
          description: '月光海面與藍色章節標記，夜間可切換至深藍底色。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'tokyo-night',
      fontFamily: '',
      accentColor: '#38bdf8',
    },
    customCss: `html:not(.dark) body { background-color: #f0f6fc; }
html:not(.dark) body .post-card { border-top: 2px solid #0284c7; border-radius: 6px; }
html.dark body { background-color: #0b1120; }
html.dark .bg-dark, html.dark .dark\\:bg-dark { background-color: #0f172a !important; }
html.dark .bg-dark-2, html.dark .dark\\:bg-dark-2 { background-color: #111827 !important; }
html.dark .post-card { border: 1px solid rgba(56, 189, 248, 0.16); border-radius: 8px; }
html.dark .markdown-body a:hover { color: #38bdf8; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'swiss-brutalist',
    name: '瑞士粗野网格 (Swiss Brutalist)',
    version: '1.1.1',
    author: 'Mereith',
    description: '用醒目编号、粗边框和大标题排列文章，适合系列作品。',
    active: false,
    builtin: true,
    manifest: {
      category: 'modern',
      inspiration: 'open-design Brutalism & Swiss Grid',
      tags: ['brutalist', 'swiss-grid', 'bold'],
      previewColor: '#e11d48',
      previewBg: '#fafaf9',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '瑞士粗野网格 (Swiss Brutalist)',
          description: '用醒目编号、粗边框和大标题排列文章，适合系列作品。',
        },
        en: {
          name: 'Swiss Brutalist',
          description: 'Bold numbers, heavy rules and large headlines for a collection of related posts.',
        },
        'zh-TW': {
          name: '瑞士粗野網格 (Swiss Brutalist)',
          description: '以醒目編號、粗邊框和大標題排列文章，適合系列作品。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'github',
      fontFamily: '',
      accentColor: '#e11d48',
    },
    customCss: `html:not(.dark) body { background-color: #f4f4f0; background-image: radial-gradient(rgba(17,17,17,0.08) 1px, transparent 1px); background-size: 20px 20px; }
html:not(.dark) #nav { border-bottom: 2px solid #111111 !important; box-shadow: none !important; background: #ffffff !important; }
html:not(.dark) body .post-card, html:not(.dark) body .card-shadow { border: 2px solid #111111 !important; border-radius: 0 !important; box-shadow: 5px 5px 0 #111111 !important; transition: transform 150ms ease, box-shadow 150ms ease; }
html:not(.dark) body .post-card:not([data-post-type="article"] > .post-card):hover { transform: translate(-2px, -2px); box-shadow: 7px 7px 0 var(--vanblog-accent, #e11d48) !important; }
html.dark body { background-color: #111111; }
html.dark #nav { border-bottom: 2px solid #f4f4f5 !important; }
html.dark .post-card, html.dark .card-shadow { border: 2px solid #e4e4e7 !important; border-radius: 0 !important; box-shadow: 5px 5px 0 var(--vanblog-accent, #fb7185) !important; }
.post-card h1, .post-card h2 { font-weight: 800; letter-spacing: -0.02em; }
.markdown-body a { text-decoration-thickness: 2px; text-underline-offset: 3px; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'atelier-bento',
    name: '工坊便当盒 (Atelier Bento)',
    version: '1.1.1',
    author: 'Mereith',
    description: '首篇文章占两列，封面拼成作品墙，适合摄影和设计作品集。',
    active: false,
    builtin: true,
    manifest: {
      category: 'modern',
      inspiration: 'open-design Atelier Zero & Bento',
      tags: ['bento', 'rounded', 'clean'],
      previewColor: '#6366f1',
      previewBg: '#f5f5f4',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '工坊便当盒 (Atelier Bento)',
          description: '首篇文章占两列，封面拼成作品墙，适合摄影和设计作品集。',
        },
        en: {
          name: 'Atelier Bento',
          description: 'A double-width feature and a grid of covers for photography and design portfolios.',
        },
        'zh-TW': {
          name: '工坊便當盒 (Atelier Bento)',
          description: '首篇文章佔兩欄，封面拼成作品牆，適合攝影與設計作品集。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'atom-one-dark',
      fontFamily: '',
      accentColor: '#6366f1',
    },
    customCss: `html:not(.dark) body { background-color: #f5f5f4; }
html.dark body { background-color: #101012; }
#nav { backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); background-color: rgba(255, 255, 255, 0.84) !important; border-bottom: 1px solid rgba(0, 0, 0, 0.06); }
html.dark #nav { background-color: rgba(24, 24, 27, 0.84) !important; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.post-card, .card-shadow { border-radius: 16px !important; border: 1px solid rgba(0, 0, 0, 0.06); box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04) !important; transition: transform 180ms ease, box-shadow 180ms ease; }
.post-card:not([data-post-type="article"] > .post-card):hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(99, 102, 241, 0.09) !important; }
html.dark .post-card, html.dark .card-shadow { border: 1px solid rgba(255, 255, 255, 0.08); background-color: #18181b !important; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'next-scholar',
    name: '学术经典 (NexT Scholar)',
    version: '1.1.1',
    author: 'Mereith',
    description: '作者资料和分类固定在左侧，右侧按篇阅读，适合整理学习笔记。',
    active: false,
    builtin: true,
    manifest: {
      category: 'classic',
      inspiration: 'Hexo NexT',
      tags: ['hexo-next', 'academic', 'classic'],
      previewColor: '#222222',
      previewBg: '#eeeeee',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '学术经典 (NexT Scholar)',
          description: '作者资料和分类固定在左侧，右侧按篇阅读，适合整理学习笔记。',
        },
        en: {
          name: 'NexT Scholar',
          description: 'Keep your profile and topics in view alongside a stream of study notes.',
        },
        'zh-TW': {
          name: '學術經典 (NexT Scholar)',
          description: '作者資料與分類固定在左側，右側按篇閱讀，適合整理學習筆記。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'github',
      fontFamily: '',
      accentColor: '#222222',
    },
    customCss: `body::before { content: ""; position: fixed; top: 0; left: 0; right: 0; height: 3px; background: var(--vanblog-accent, #222222); z-index: 60; }
html.dark body::before { background: #e5e7eb; }
html:not(.dark) body { background-color: #efefef; }
html.dark body { background-color: #15161a; }
.post-card, .card-shadow { border-radius: 2px !important; box-shadow: 0 2px 2px 0 rgba(0, 0, 0, 0.08), 0 3px 1px -2px rgba(0, 0, 0, 0.06), 0 1px 5px 0 rgba(0, 0, 0, 0.08) !important; }
.markdown-body h2 { border-bottom: 1px dotted #d1d5db; padding-bottom: 0.35rem; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'fluid-glass',
    name: '流光毛玻璃 (Fluid Glass)',
    version: '1.1.1',
    author: 'Mereith',
    description: '山景横幅下按左右交替排列图文，适合旅行和照片日记。',
    active: false,
    builtin: true,
    manifest: {
      category: 'modern',
      inspiration: 'Hexo Fluid',
      tags: ['hexo-fluid', 'glassmorphism', 'gradient'],
      previewColor: '#0ea5e9',
      previewBg: '#f0f9ff',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '流光毛玻璃 (Fluid Glass)',
          description: '山景横幅下按左右交替排列图文，适合旅行和照片日记。',
        },
        en: {
          name: 'Fluid Glass',
          description: 'A mountain panorama above alternating photos and text for travel journals.',
        },
        'zh-TW': {
          name: '流光毛玻璃 (Fluid Glass)',
          description: '山景橫幅下交錯排列圖文，適合旅行與照片日記。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'tokyo-night',
      fontFamily: '',
      accentColor: '#0ea5e9',
    },
    customCss: `html:not(.dark) body { background: linear-gradient(180deg, #e0f2fe 0%, #f8fafc 280px, #f8fafc 100%); }
html.dark body { background: linear-gradient(180deg, #0c192c 0%, #0f172a 280px, #0f172a 100%); }
#nav { backdrop-filter: blur(16px) saturate(160%); -webkit-backdrop-filter: blur(16px) saturate(160%); background: rgba(255, 255, 255, 0.72) !important; border-bottom: 1px solid rgba(14, 165, 233, 0.14); }
html.dark #nav { background: rgba(15, 23, 42, 0.92) !important; border-bottom: 1px solid rgba(56, 189, 248, 0.16); }
.post-card, .card-shadow { border-radius: 14px !important; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06) !important; }
html.dark .post-card, html.dark .card-shadow { background: rgba(30, 41, 59, 0.85) !important; border: 1px solid rgba(148, 163, 184, 0.15); }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'terminal-cyber',
    name: '终端极客 (Terminal Cyber)',
    version: '1.1.1',
    author: 'Mereith',
    description: '用终端提示符和等宽字体排出更新日志，方便快速浏览技术笔记。',
    active: false,
    builtin: true,
    manifest: {
      category: 'developer',
      inspiration: 'open-design Hermes Terminal & Hexo Cactus',
      tags: ['terminal', 'monospace', 'hacker'],
      previewColor: '#10b981',
      previewBg: '#090d0c',
      previewCard: '#111917',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '终端极客 (Terminal Cyber)',
          description: '用终端提示符和等宽字体排出更新日志，方便快速浏览技术笔记。',
        },
        en: {
          name: 'Terminal Cyber',
          description: 'A compact, monospaced log with shell prompts for technical notes.',
        },
        'zh-TW': {
          name: '終端極客 (Terminal Cyber)',
          description: '用終端提示符與等寬字體排出更新日誌，方便瀏覽技術筆記。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: true,
      codeTheme: 'atom-one-dark',
      fontFamily: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace',
      accentColor: '#10b981',
    },
    customCss: `html:not(.dark) body { background-color: #f3f7f5; }
html.dark body { background-color: #090d0c; color: #d1fae5; }
html.dark .post-card, html.dark .card-shadow { background-color: #101715 !important; border: 1px solid rgba(16, 185, 129, 0.28) !important; border-radius: 4px !important; box-shadow: none !important; }
html:not(.dark) body .post-card, html:not(.dark) body .card-shadow { border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 4px !important; box-shadow: none !important; }
.post-card h1, .post-card h2, .markdown-body h1, .markdown-body h2, .markdown-body h3 { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; }
.markdown-body h2::before { content: "> "; color: var(--vanblog-accent, #10b981); }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'nordic-calm',
    name: '北欧霜雪 (Nordic Calm)',
    version: '1.1.1',
    author: 'Mereith',
    description: '雪山插画、灰蓝底色和宽松单栏，适合按时间阅读日记。',
    active: false,
    builtin: true,
    manifest: {
      category: 'minimal',
      inspiration: 'Nord Palette',
      tags: ['nord', 'calm', 'low-fatigue'],
      previewColor: '#5e81ac',
      previewBg: '#eceff4',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '北欧霜雪 (Nordic Calm)',
          description: '雪山插画、灰蓝底色和宽松单栏，适合按时间阅读日记。',
        },
        en: {
          name: 'Nordic Calm',
          description: 'Snowy peaks and a spacious blue-grey column for a chronological journal.',
        },
        'zh-TW': {
          name: '北歐霜雪 (Nordic Calm)',
          description: '雪山插畫、灰藍底色和寬鬆單欄，適合按時間閱讀日記。',
        },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      centeredLayout: false,
      codeTheme: 'tokyo-night',
      fontFamily: '',
      accentColor: '#5e81ac',
    },
    customCss: `html:not(.dark) body { background-color: #eceff4; color: #2e3440; }
html:not(.dark) body .post-card, html:not(.dark) body .card-shadow { background-color: #f8fafc !important; border: 1px solid #d8dee9; border-radius: 10px; box-shadow: 0 2px 10px rgba(46, 52, 64, 0.05) !important; }
html.dark body { background-color: #242933; color: #e5e9f0; }
html.dark #nav { background-color: #2e3440 !important; border-bottom: 1px solid #3b4252; }
html.dark .post-card, html.dark .card-shadow { background-color: #2e3440 !important; border: 1px solid #3b4252; border-radius: 10px; }
.markdown-body blockquote { border-left: 3px solid var(--vanblog-accent, #5e81ac); }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'research-folio',
    name: '学术主页 (Research Folio)',
    version: '1.0.0',
    author: 'Mereith',
    description: '展示个人简介与研究方向，按论文、项目和研究笔记整理文章。可添加简历和学术主页链接。',
    active: false,
    builtin: true,
    manifest: {
      category: 'academic',
      tags: ['research', 'publications', 'portfolio'],
      previewColor: '#7b2538',
      previewBg: '#f7f5ef',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: '学术主页 (Research Folio)',
          description: '展示个人简介与研究方向，按论文、项目和研究笔记整理文章。可添加简历和学术主页链接。',
        },
        'zh-TW': {
          name: '學術主頁 (Research Folio)',
          description: '展示個人簡介與研究方向，按論文、專案與研究筆記整理文章。可加入履歷與學術主頁連結。',
        },
        en: {
          name: 'Research Folio',
          description: 'Introduce your research, link to your CV and group posts into publications, projects and notes.',
        },
      },
      configSchema: [
        ...SHARED_CONFIG_SCHEMA,
        { key: 'affiliation', type: 'string', label: '单位与职务', labelEn: 'Affiliation and role', labelTw: '機構與職務' },
        { key: 'publications', type: 'string', label: '论文分类', labelEn: 'Publication categories', labelTw: '論文分類' },
        { key: 'projects', type: 'string', label: '项目分类', labelEn: 'Project categories', labelTw: '專案分類' },
        { key: 'cvUrl', type: 'string', label: '简历链接', labelEn: 'CV link', labelTw: '履歷連結' },
        { key: 'scholarUrl', type: 'string', label: '学术主页链接', labelEn: 'Scholar profile link', labelTw: '學術主頁連結' },
      ],
    },
    config: {
      centeredLayout: false, codeTheme: 'default', fontFamily: 'Georgia, "Songti SC", serif',
      accentColor: '#7b2538', affiliation: '', cvUrl: '', scholarUrl: '',
      publications: '论文,論文,Paper,Papers,Publications', projects: '项目,項目,專案,Project,Projects',
    },
    customCss: `html:not(.dark) body { background: #fcfbf7; }
html.dark body { background: #15191c; }
[data-vanblog-theme="research-folio"] .reader-title { font-family: Georgia, "Songti SC", serif; }
[data-vanblog-theme="research-folio"] .post-card { box-shadow: none; border-radius: 0; }`,
    customHead: '',
    customScript: '',
  },
  ...motionThemes(SHARED_CONFIG_SCHEMA),
  {
    themeId: 'photo-journal',
    name: '摄影画廊',
    version: '2.0.0',
    author: 'Mereith',
    description: '有封面的文章可横滑看图，完整目录按日期列出图文和纯文字文章。',
    active: false,
    builtin: true,
    manifest: {
      category: 'editorial',
      tags: ['photography', 'gallery', 'i18n'],
      previewColor: '#186059',
      previewBg: '#f7f7f2',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': { name: '摄影画廊', description: '有封面的文章可横滑看图，完整目录按日期列出图文和纯文字文章。' },
        'zh-TW': { name: '攝影畫廊', description: '有封面的文章可橫滑看圖，完整目錄按日期列出圖文和純文字文章。' },
        en: { name: 'Photo Journal', description: 'Swipe through cover photos or browse the dated index, which includes posts without photos.' },
      },
      configSchema: SHARED_CONFIG_SCHEMA,
    },
    config: {
      accentColor: '#186059', centeredLayout: false, fontFamily: '', codeTheme: 'default',
      articleSize: 18, articleLeading: 1.65,
    },
    customCss: 'html:not(.dark) body { background: #f7f7f2; } html.dark body { background: #111614; }',
    customHead: '',
    customScript: '',
  },
];

const retiredThemes = new Set(['default', 'nordic-calm', 'midnight-ocean', 'fluid-glass']);
export const BUILTIN_THEMES = THEME_SEEDS.filter(seed => !retiredThemes.has(seed.themeId));

// Fingerprints of previously shipped, unmodified styles. Upgrades must never
// overwrite CSS edited in the admin, even when the metadata version changes.
const PREVIOUS_BUILTIN_CSS: Record<string, string | string[]> = {
  'vanblog-v2': [
    'ec612447ce9116257fd457d588a0f353b569efc27ea9d4ae6bf1b31f9bd08c3d',
    '126e559d282473253ec21e96311e0bb81706ac9f62848935e686484723612c76',
  ],
  'editorial-serif': 'eaecb619edab5cb2f259884da2ab7a40b4060a53e73fdb5ab3a8150c75b76677',
  'minimal-mono': '6eb89b0db804545799eb003e7e5b45e576bf4799545039e88ce2c472d4238ae4',
  'midnight-ocean': 'e0a48800cfee8845dffe1b932a3d07449260f8e51c58f91ac0abbe30ed931fcd',
  'swiss-brutalist': '2f1aff6df11bef52936eba00ae9b32ed6a353feaea3d522ba91d79337cdf4132',
  'atelier-bento': '965a0d3456dcf16f2efc769c5f7aa45187b4d23d638911fa84a7b193f9c5c7ba',
  'next-scholar': 'f6aa8c5de3cd6c41a346ac69ece9372a2c423409e5afecbc187b4f32f0339a97',
  'fluid-glass': '0cac76e9a6a4b7250c7e70f69b27ab7db9eaa23543336327a4d903e6e17fde3e',
  'terminal-cyber': 'a6cec65060f7eac3bb29befc0ed963b0caa3df98b882058538e037f40db9528b',
  'nordic-calm': '95d935abec02c75f15b369f4e8589b283df109a86d7ed42a44d168cafb78662d',
};

interface CodeThemePalette {
  bg: string;
  fg: string;
  border: string;
  header: string;
  hoverBg: string;
  scrollThumb: string;
  lineNumber: string;
  lineNumberBorder: string;
  comment: string;
  meta: string;
  keyword: string;
  builtin: string;
  string: string;
  number: string;
  title: string;
  attr: string;
  tag: string;
  bullet: string;
  additionBg: string;
  deletionBg: string;
}

export const CODE_THEME_PALETTES: Record<string, CodeThemePalette> = {
  'tokyo-night': {
    bg: '#1a1b26',
    fg: '#c0caf5',
    border: 'rgba(192, 202, 245, 0.14)',
    header: '#9aa5ce',
    hoverBg: 'rgba(192, 202, 245, 0.14)',
    scrollThumb: 'rgba(192, 202, 245, 0.28)',
    lineNumber: '#7c86b3',
    lineNumberBorder: 'rgba(192, 202, 245, 0.16)',
    comment: '#7c86b3',
    meta: '#73daca',
    keyword: '#bb9af7',
    builtin: '#2ac3de',
    string: '#9ece6a',
    number: '#ff9e64',
    title: '#7aa2f7',
    attr: '#7dcfff',
    tag: '#f7768e',
    bullet: '#e0af68',
    additionBg: 'rgba(158, 206, 106, 0.14)',
    deletionBg: 'rgba(247, 118, 142, 0.14)',
  },
  'atom-one-dark': {
    bg: '#282c34',
    fg: '#abb2bf',
    border: 'rgba(171, 178, 191, 0.16)',
    header: '#9aa2b1',
    hoverBg: 'rgba(171, 178, 191, 0.14)',
    scrollThumb: 'rgba(171, 178, 191, 0.28)',
    lineNumber: '#8b95a7',
    lineNumberBorder: 'rgba(171, 178, 191, 0.16)',
    comment: '#8b95a7',
    meta: '#61afef',
    keyword: '#c678dd',
    builtin: '#e5c07b',
    string: '#98c379',
    number: '#d19a66',
    title: '#61afef',
    attr: '#56b6c2',
    tag: '#e87a82',
    bullet: '#e5c07b',
    additionBg: 'rgba(152, 195, 121, 0.14)',
    deletionBg: 'rgba(232, 122, 130, 0.14)',
  },
};

export function compileCodeThemeCss(codeTheme?: string): string {
  const palette = codeTheme ? CODE_THEME_PALETTES[codeTheme] : undefined;
  if (!palette) return '';
  const blockPre = '.markdown-body pre:has(> .code-block-wrapper), .markdown-body pre:has(> code.hljs)';
  const hljs = '.markdown-body pre code.hljs';
  return [
    `${blockPre} { background-color: ${palette.bg} !important; border-color: ${palette.border} !important; color: ${palette.fg}; color-scheme: dark; --scroll-thumb: ${palette.scrollThumb}; }`,
    `${hljs} { background: transparent !important; color: ${palette.fg} !important; }`,
    `.markdown-body pre:has(> .code-block-wrapper) .header-right { color: ${palette.header} !important; }`,
    `.markdown-body pre:has(> .code-block-wrapper) .code-copy-btn:hover { background-color: ${palette.hoverBg} !important; }`,
    `.markdown-body pre:has(> .code-block-wrapper) .code-copy-btn::before { filter: brightness(1.45); }`,
    `.markdown-body pre:has(> .code-block-wrapper) .code-line-number { color: ${palette.lineNumber} !important; border-right-color: ${palette.lineNumberBorder} !important; }`,
    `${hljs} .hljs-comment, ${hljs} .hljs-quote { color: ${palette.comment} !important; font-style: italic; }`,
    `${hljs} .hljs-doctag, ${hljs} .hljs-meta { color: ${palette.meta} !important; }`,
    `${hljs} .hljs-keyword, ${hljs} .hljs-selector-tag, ${hljs} .hljs-template-tag { color: ${palette.keyword} !important; }`,
    `${hljs} .hljs-built_in, ${hljs} .hljs-type, ${hljs} .hljs-class { color: ${palette.builtin} !important; }`,
    `${hljs} .hljs-string, ${hljs} .hljs-meta .hljs-string, ${hljs} .hljs-regexp { color: ${palette.string} !important; }`,
    `${hljs} .hljs-number, ${hljs} .hljs-literal, ${hljs} .hljs-symbol { color: ${palette.number} !important; }`,
    `${hljs} .hljs-title, ${hljs} .hljs-function, ${hljs} .hljs-section, ${hljs} .hljs-meta .hljs-keyword { color: ${palette.title} !important; }`,
    `${hljs} .hljs-attr, ${hljs} .hljs-attribute, ${hljs} .hljs-variable, ${hljs} .hljs-template-variable { color: ${palette.attr} !important; }`,
    `${hljs} .hljs-tag, ${hljs} .hljs-name { color: ${palette.tag} !important; }`,
    `${hljs} .hljs-params, ${hljs} .hljs-subst, ${hljs} .hljs-formula { color: ${palette.fg} !important; }`,
    `${hljs} .hljs-bullet, ${hljs} .hljs-link, ${hljs} .hljs-selector-attr, ${hljs} .hljs-selector-class, ${hljs} .hljs-selector-id, ${hljs} .hljs-selector-pseudo { color: ${palette.bullet} !important; }`,
    `${hljs} .hljs-addition { color: ${palette.string} !important; background-color: ${palette.additionBg} !important; }`,
    `${hljs} .hljs-deletion { color: ${palette.tag} !important; background-color: ${palette.deletionBg} !important; }`,
  ].join('\n');
}

@Injectable()
export class ThemeProvider {
  private readonly logger = new Logger(ThemeProvider.name);

  constructor(
    @InjectModel('Theme') private readonly themeModel: Model<ThemeDocument>,
    private readonly isrProvider: ISRProvider,
  ) {}

  async ensureBuiltinThemes() {
    const existing = await this.themeModel.find({}).exec();
    const hasAnyActive = existing.some((t) => t.active);
    for (const rawSeed of THEME_SEEDS) {
      const found = existing.find((t) => t.themeId === rawSeed.themeId);
      if (!found && retiredThemes.has(rawSeed.themeId)) continue;
      const seed = {
        ...rawSeed,
        manifest: {
          ...(rawSeed.manifest || {}),
          layout:
            (rawSeed.manifest as any)?.layout ||
            THEME_LAYOUT_BLUEPRINTS[rawSeed.themeId] ||
            { shell: 'classic' },
        },
      };
      if (!found) {
        await this.themeModel.create({
          ...seed,
          active: hasAnyActive ? false : seed.active,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      } else {
        const needsMetadataSync =
          found.author === 'VanBlog Team' ||
          found.version !== seed.version ||
          !(found.manifest as any)?.i18n ||
          !(found.manifest as any)?.layout ||
          (found.manifest as any)?.layout?.shell !== seed.manifest.layout.shell ||
          !(found.manifest as any)?.layout?.header;
        if (needsMetadataSync && found.builtin) {
          const previous = PREVIOUS_BUILTIN_CSS[seed.themeId];
          const hash = createHash('sha256').update(found.customCss || '').digest('hex');
          const upgradeCss = Array.isArray(previous) ? previous.includes(hash) : previous === hash;
          await this.themeModel.updateOne(
            { themeId: seed.themeId },
            {
              ...(upgradeCss ? { customCss: seed.customCss } : {}),
              ...(seed.themeId === 'vanblog-v2' && found.description === '首页突出第一篇文章，其余文章分两栏展示。如果没配封面，会自动生成插图。'
                ? { description: seed.description } : {}),
              author: seed.author,
              version: seed.version,
              manifest: {
                ...(found.manifest || {}),
                ...seed.manifest,
                layout: { ...(found.manifest as any)?.layout, ...seed.manifest.layout },
              },
              updatedAt: new Date(),
            },
          );
        }
      }
    }
  }

  async activateFreshInstallDefaultTheme() {
    await this.ensureBuiltinThemes();
    const target = await this.themeModel.findOne({ themeId: 'vanblog-v2' }).exec();
    if (!target) return;
    await this.themeModel.updateMany({}, { active: false });
    await this.themeModel.updateOne(
      { themeId: 'vanblog-v2' },
      { active: true, updatedAt: new Date() },
    );
  }

  async listThemes() {
    await this.ensureBuiltinThemes();
    return this.themeModel.find({}).sort({ builtin: -1, createdAt: 1 }).exec();
  }

  async getActiveTheme() {
    await this.ensureBuiltinThemes();
    const active = await this.themeModel.findOne({ active: true }).exec();
    if (active) return active;
    const classic = await this.themeModel.findOne({ themeId: 'default' }).exec();
    return classic || this.themeModel.findOne({ themeId: 'vanblog-v2' }).exec();
  }

  compileThemeCss(theme: any): string {
    if (!theme) return '';
    const chunks: string[] = [];
    const cfg = theme.config || {};
    if (cfg.accentColor) {
      chunks.push(
        `:root { --vanblog-accent: ${String(cfg.accentColor).replace(/[;{}<>]/g, '')}; }`,
      );
    }
    if (cfg.fontFamily) {
      chunks.push(
        `.markdown-body { font-family: ${String(cfg.fontFamily).replace(/[;{}<>]/g, '')}; }`,
      );
    }
    // These settings affect article text, not page chrome, listings or comments.
    const reading: string[] = [];
    if (Number.isInteger(cfg.articleSize) && cfg.articleSize >= 14 && cfg.articleSize <= 24)
      reading.push(`font-size: ${cfg.articleSize}px`);
    if (
      Number.isFinite(cfg.articleLeading) &&
      cfg.articleLeading >= 1.3 &&
      cfg.articleLeading <= 2.4
    )
      reading.push(`line-height: ${cfg.articleLeading}`);
    if (cfg.fontFamily && cfg.overrideArticleFont === true)
      reading.push(`font-family: ${String(cfg.fontFamily).replace(/[;{}<>]/g, '')}`);
    if (reading.length)
      chunks.push(
        `[data-post-type="article"] .post-content .markdown-body { ${reading.join('; ')}; }`,
      );
    if (cfg.centeredLayout) {
      chunks.push(
        `@media (min-width: 1024px) { .vanblog-main-grid:not(:has(#toc-card)) { max-width: 820px; margin-left: auto; margin-right: auto; } }`,
      );
    }
    if (cfg.centeredLayout && theme.themeId === 'vanblog-v2') {
      chunks.push('.studio-feed { --studio-columns: minmax(0, 1fr); }');
    }
    const codeThemeCss = compileCodeThemeCss(cfg.codeTheme);
    if (codeThemeCss) {
      chunks.push(codeThemeCss);
    }
    if (theme.customCss) {
      chunks.push(String(theme.customCss));
    }
    return chunks.join('\n');
  }

  async getPublicActiveThemePayload() {
    const theme = await this.getActiveTheme();
    if (!theme) {
      return {
        themeId: 'default',
        name: 'VanBlog 经典主题',
        config: {},
        layout: THEME_LAYOUT_BLUEPRINTS.default,
        compiledCss: '',
        customHead: '',
        customScript: '',
      };
    }
    const layout =
      (theme.manifest as any)?.layout ||
      THEME_LAYOUT_BLUEPRINTS[theme.themeId] ||
      { shell: 'classic' };
    return {
      themeId: theme.themeId,
      name: theme.name,
      version: theme.version,
      config: theme.config || {},
      layout,
      compiledCss: this.compileThemeCss(theme),
      customHead: theme.customHead || '',
      customScript: theme.customScript || '',
    };
  }

  async activateTheme(themeId: string) {
    await this.ensureBuiltinThemes();
    const target = await this.themeModel.findOne({ themeId }).exec();
    if (!target) {
      throw new NotFoundException(`主题 ${themeId} 不存在`);
    }
    await this.themeModel.updateMany({}, { active: false });
    await this.themeModel.updateOne({ themeId }, { active: true, updatedAt: new Date() });
    this.isrProvider.activeAll(`切换主题至 ${target.name} 触发增量渲染`);
    return this.themeModel.findOne({ themeId }).exec();
  }

  async updateTheme(
    themeId: string,
    patch: {
      name?: string;
      description?: string;
      config?: Record<string, any>;
      customCss?: string;
      customHead?: string;
      customScript?: string;
    },
  ) {
    await this.ensureBuiltinThemes();
    const target = await this.themeModel.findOne({ themeId }).exec();
    if (!target) {
      throw new NotFoundException(`主题 ${themeId} 不存在`);
    }
    const update: Record<string, any> = { updatedAt: new Date() };
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.description !== undefined) update.description = patch.description;
    if (patch.config !== undefined) update.config = { ...(target.config || {}), ...patch.config };
    if (
      patch.config?.fontFamily !== undefined &&
      patch.config.fontFamily !== target.config?.fontFamily &&
      patch.config.overrideArticleFont === undefined
    )
      update.config.overrideArticleFont = true;
    if (patch.customCss !== undefined) update.customCss = patch.customCss;
    if (patch.customHead !== undefined) update.customHead = patch.customHead;
    if (patch.customScript !== undefined) update.customScript = patch.customScript;

    await this.themeModel.updateOne({ themeId }, update);
    if (target.active) {
      this.isrProvider.activeAll(`更新当前主题 ${target.name} 配置触发增量渲染`);
    }
    return this.themeModel.findOne({ themeId }).exec();
  }

  async createCustomTheme(dto: {
    themeId: string;
    name: string;
    version?: string;
    author?: string;
    description?: string;
    config?: Record<string, any>;
    customCss?: string;
    customHead?: string;
    customScript?: string;
    manifest?: Record<string, any>;
  }) {
    const themeId = String(dto.themeId || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '');
    if (!themeId) {
      throw new BadRequestException('themeId 仅支持字母、数字、连字符和下划线');
    }
    const existing = await this.themeModel.findOne({ themeId }).exec();
    if (existing) {
      throw new BadRequestException(`主题 ID "${themeId}" 已存在`);
    }
    return this.themeModel.create({
      themeId,
      name: dto.name || themeId,
      version: dto.version || '1.0.0',
      author: dto.author || 'Custom',
      description: dto.description || '',
      active: false,
      builtin: false,
      manifest: dto.manifest || {},
      config: dto.config || {},
      customCss: dto.customCss || '',
      customHead: dto.customHead || '',
      customScript: dto.customScript || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async exportThemePackage(themeId: string) {
    await this.ensureBuiltinThemes();
    const theme = await this.themeModel.findOne({ themeId }).exec();
    if (!theme) {
      throw new NotFoundException(`主题 ${themeId} 不存在`);
    }
    return {
      schemaVersion: 2,
      kind: 'vanblog-theme-package',
      themeId: theme.themeId,
      name: theme.name,
      version: theme.version,
      author: theme.author,
      description: theme.description,
      manifest: {
        ...(theme.manifest || {}),
        layout:
          (theme.manifest as any)?.layout ||
          THEME_LAYOUT_BLUEPRINTS[theme.themeId] ||
          { shell: 'classic' },
      },
      config: theme.config || {},
      customCss: theme.customCss || '',
      customHead: theme.customHead || '',
      customScript: theme.customScript || '',
    };
  }

  async importThemePackage(input: {
    url?: string;
    package?: Record<string, any>;
    overwrite?: boolean;
  }) {
    let pkg: Record<string, any> | null = input?.package || null;
    if (!pkg && input?.url) {
      const rawUrl = String(input.url).trim();
      if (!/^https?:\/\//i.test(rawUrl)) {
        throw new BadRequestException('主题包 URL 必须以 http:// 或 https:// 开头');
      }
      const res = await fetch(rawUrl, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) {
        throw new BadRequestException(`拉取远程主题包失败: HTTP ${res.status}`);
      }
      pkg = (await res.json()) as Record<string, any>;
    }
    if (!pkg || typeof pkg !== 'object') {
      throw new BadRequestException('请提供合法的 .vbtheme.json 主题包内容或远程 URL');
    }
    const themeId = String(pkg.themeId || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '');
    if (!themeId) {
      throw new BadRequestException('主题包缺少有效的 themeId');
    }
    const existing = await this.themeModel.findOne({ themeId }).exec();
    if (existing) {
      if (existing.builtin) {
        throw new BadRequestException(`内置主题 "${themeId}" 不可覆盖，请修改 themeId 后导入`);
      }
      if (!input.overwrite) {
        throw new BadRequestException(`主题 "${themeId}" 已存在（勾选覆盖可更新）`);
      }
      await this.themeModel.updateOne(
        { themeId },
        {
          name: pkg.name || existing.name,
          version: pkg.version || existing.version,
          author: pkg.author || existing.author,
          description: pkg.description ?? existing.description,
          manifest: pkg.manifest || existing.manifest || {},
          config: pkg.config || existing.config || {},
          customCss: pkg.customCss ?? existing.customCss ?? '',
          customHead: pkg.customHead ?? existing.customHead ?? '',
          customScript: pkg.customScript ?? existing.customScript ?? '',
          updatedAt: new Date(),
        },
      );
      if (existing.active) {
        this.isrProvider.activeAll(`更新导入主题 ${themeId} 触发增量渲染`);
      }
      return this.themeModel.findOne({ themeId }).exec();
    }
    return this.createCustomTheme({
      themeId,
      name: pkg.name || themeId,
      version: pkg.version || '1.0.0',
      author: pkg.author || 'Community',
      description: pkg.description || '',
      manifest: pkg.manifest || { layout: { shell: 'studio' } },
      config: pkg.config || {},
      customCss: pkg.customCss || '',
      customHead: pkg.customHead || '',
      customScript: pkg.customScript || '',
    });
  }

  async deleteTheme(themeId: string) {
    const target = await this.themeModel.findOne({ themeId }).exec();
    if (!target) {
      throw new NotFoundException(`主题 ${themeId} 不存在`);
    }
    if (target.builtin) {
      throw new BadRequestException('内置主题不可删除');
    }
    if (target.active) {
      throw new BadRequestException('请先切换到其他主题后再删除当前激活主题');
    }
    await this.themeModel.deleteOne({ themeId });
    return { deleted: true };
  }
}
