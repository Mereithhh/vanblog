import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ThemeDocument } from 'src/scheme/theme.schema';
import { ISRProvider } from '../isr/isr.provider';

export interface ThemeLayoutBlueprint {
  shell: 'classic' | 'studio' | 'fluid' | 'next-rail' | 'cactus' | 'bento';
  heroGradient?: string;
  heroDarkGradient?: string;
  heroTagline?: string;
  cardColumns?: 1 | 2 | 3;
  railBg?: string;
  terminalPrompt?: boolean;
  brutalist?: boolean;
}

export const THEME_LAYOUT_BLUEPRINTS: Record<string, ThemeLayoutBlueprint> = {
  default: { shell: 'classic', cardColumns: 1 },
  'vanblog-v2': { shell: 'studio', cardColumns: 2 },
  'editorial-serif': { shell: 'next-rail', railBg: '#2b241f', cardColumns: 1 },
  'minimal-mono': { shell: 'cactus', terminalPrompt: false, cardColumns: 1 },
  'midnight-ocean': {
    shell: 'fluid',
    heroGradient: 'linear-gradient(135deg, #061428 0%, #0d2b52 55%, #164e63 100%)',
    heroDarkGradient: 'linear-gradient(135deg, #030a14 0%, #091d38 55%, #0e3447 100%)',
    cardColumns: 2,
  },
  'swiss-brutalist': { shell: 'bento', brutalist: true, cardColumns: 3 },
  'atelier-bento': { shell: 'bento', brutalist: false, cardColumns: 3 },
  'next-scholar': { shell: 'next-rail', railBg: '#18181b', cardColumns: 1 },
  'fluid-glass': {
    shell: 'fluid',
    heroGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 48%, #0284c7 100%)',
    heroDarkGradient: 'linear-gradient(135deg, #090d16 0%, #172554 50%, #0c4a6e 100%)',
    cardColumns: 2,
  },
  'terminal-cyber': { shell: 'cactus', terminalPrompt: true, cardColumns: 1 },
  'nordic-calm': { shell: 'studio', cardColumns: 2 },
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

export const BUILTIN_THEMES: BuiltinThemeSeed[] = [
  {
    themeId: 'default',
    name: 'VanBlog 默认主题',
    version: '2.0.0',
    author: 'Mereith',
    description: 'VanBlog 经典默认主题，极致简洁与快速加载，老站点升级 100% 保持原版视觉体验。',
    active: true,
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
          name: 'VanBlog 默认主题',
          description: 'VanBlog 经典默认主题，极致简洁与快速加载，100% 保持原版视觉体验。',
        },
        en: {
          name: 'VanBlog Default',
          description:
            'The classic VanBlog look — ultra-clean, blazing fast, and 100% faithful to the original design.',
        },
        'zh-TW': {
          name: 'VanBlog 預設主題',
          description: 'VanBlog 經典預設主題，極致簡潔與快速載入，100% 保持原版視覺體驗。',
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
    name: 'VanBlog Studio 2.0 (旗舰新默认)',
    version: '2.0.0',
    author: 'Mereith',
    description:
      'VanBlog v2.0 全新旗舰美学：极简现代排版、细腻微边框卡片、毛玻璃导航与高对比暗黑模式，新安装站点默认启用，老站点可一键体验。',
    active: false,
    builtin: true,
    manifest: {
      category: 'modern',
      inspiration: 'VanBlog 2.0 · Linear & Vercel Studio',
      tags: ['v2-flagship', 'modern', 'i18n', 'minimal'],
      previewColor: '#18181b',
      previewBg: '#fafafa',
      previewCard: '#ffffff',
      supportsDark: true,
      i18n: {
        'zh-CN': {
          name: 'VanBlog Studio 2.0 (旗舰新默认)',
          description:
            'VanBlog v2.0 全新旗舰美学：极简现代排版、细腻微边框卡片、毛玻璃导航与高对比暗黑模式，新安装站点默认启用。',
        },
        en: {
          name: 'VanBlog Studio 2.0 (Flagship)',
          description:
            'The flagship VanBlog 2.0 aesthetic: refined typography, crisp 1px hairline cards, frosted sticky header, and deep zinc dark mode.',
        },
        'zh-TW': {
          name: 'VanBlog Studio 2.0 (旗艦新預設)',
          description:
            'VanBlog v2.0 全新旗艦美學：極簡現代排版、細膩微邊框卡片、毛玻璃導覽與高對比暗黑模式。',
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
    customCss: `body:not(.dark) { background-color: #fafafa; color: #09090b; }
body:not(.dark) header { backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%); background-color: rgba(255, 255, 255, 0.82) !important; border-bottom: 1px solid #e4e4e7 !important; box-shadow: none !important; }
body:not(.dark) .post-card, body:not(.dark) .card-shadow { background-color: #ffffff !important; border: 1px solid #e4e4e7 !important; border-radius: 12px !important; box-shadow: 0 1px 2px rgba(9, 9, 11, 0.03) !important; transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease; }
body:not(.dark) .post-card:hover { border-color: #d4d4d8 !important; box-shadow: 0 8px 24px rgba(9, 9, 11, 0.05) !important; }
html.dark body { background-color: #09090b; color: #fafafa; }
html.dark header { backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%); background-color: rgba(9, 9, 11, 0.82) !important; border-bottom: 1px solid #27272a !important; box-shadow: none !important; }
html.dark .post-card, html.dark .card-shadow, html.dark .dark\\:bg-dark { background-color: #111113 !important; border: 1px solid #27272a !important; border-radius: 12px !important; box-shadow: none !important; }
html.dark .post-card:hover { border-color: #3f3f46 !important; }
.post-card h1, .post-card h2 { letter-spacing: -0.025em; font-weight: 700; }
.markdown-body { line-height: 1.85; font-size: 15.5px; }
.markdown-body pre { border-radius: 10px !important; border: 1px solid rgba(148, 163, 184, 0.2); }
.markdown-body blockquote { border-left: 3px solid var(--vanblog-accent, #2563eb); border-radius: 0 8px 8px 0; background: rgba(37, 99, 235, 0.04); padding: 0.65rem 1rem; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'editorial-serif',
    name: '书卷阅读 (Editorial)',
    version: '1.1.0',
    author: 'Mereith',
    description: '温和纸感背景与衬线排版，灵感源自杂志专栏与 Claude 暖纸阅读美学，适合长文写作。',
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
          description: '温和纸感背景与衬线排版，灵感源自杂志专栏与暖纸阅读美学，适合长文写作。',
        },
        en: {
          name: 'Editorial Serif',
          description:
            'Warm paper canvas with classic serif typography inspired by literary journals and open-design editorial craft.',
        },
        'zh-TW': {
          name: '書卷閱讀 (Editorial)',
          description: '溫和紙感背景與襯線排版，靈感源自雜誌專欄與暖紙閱讀美學，適合長文寫作。',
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
    customCss: `body:not(.dark) { background-color: #faf7f2; color: #2b2623; }
body:not(.dark) header { background-color: rgba(255, 253, 249, 0.92) !important; border-bottom: 1px solid #e7e0d3; }
body:not(.dark) .post-card, body:not(.dark) .card-shadow { background-color: #fffdf9 !important; box-shadow: 0 1px 3px rgba(60, 42, 24, 0.06) !important; border: 1px solid #ece5d8; border-radius: 6px; }
html.dark body { background-color: #191715; }
html.dark .post-card { border: 1px solid #2e2925; border-radius: 6px; }
.markdown-body { font-family: "Noto Serif SC", Georgia, "Times New Roman", serif; line-height: 1.9; letter-spacing: 0.01em; }
.markdown-body blockquote { border-left: 3px solid var(--vanblog-accent, #c96442); background: rgba(201, 100, 66, 0.05); padding: 0.6rem 1rem; border-radius: 0 4px 4px 0; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'minimal-mono',
    name: '极简主义 (Minimal)',
    version: '1.1.0',
    author: 'Mereith',
    description: '去装饰化的黑白极简风格，灵感源自 open-design Minimal，克制留白、突出文字本身。',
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
          description: '去装饰化的黑白极简风格，克制留白、突出文字本身。',
        },
        en: {
          name: 'Minimal Mono',
          description:
            'Distraction-free monochrome minimalism with generous whitespace and crisp hairline borders.',
        },
        'zh-TW': {
          name: '極簡主義 (Minimal)',
          description: '去裝飾化的黑白極簡風格，克制留白、突出文字本身。',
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
    customCss: `body:not(.dark) { background-color: #ffffff; }
.card-shadow, .dark\\:card-shadow-dark { box-shadow: none !important; border: 1px solid rgba(128, 128, 128, 0.16); border-radius: 4px; }
header { box-shadow: none !important; border-bottom: 1px solid rgba(128, 128, 128, 0.16); }
.markdown-body { line-height: 1.85; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'midnight-ocean',
    name: '深海夜色 (Midnight Ocean)',
    version: '1.1.0',
    author: 'Mereith',
    description: '针对暗黑与夜间阅读深度调优的深蓝微光配色，护眼高对比。',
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
          description: '针对暗黑与夜间阅读深度调优的深蓝微光配色，护眼高对比。',
        },
        en: {
          name: 'Midnight Ocean',
          description:
            'Deep navy palette with luminous sky-blue highlights tuned for late-night reading and dark mode lovers.',
        },
        'zh-TW': {
          name: '深海夜色 (Midnight Ocean)',
          description: '針對暗黑與夜間閱讀深度調優的深藍微光配色，護眼高對比。',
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
    customCss: `body:not(.dark) { background-color: #f0f6fc; }
body:not(.dark) .post-card { border-top: 2px solid #0284c7; border-radius: 6px; }
html.dark body { background-color: #0b1120; }
html.dark .bg-dark, html.dark .dark\\:bg-dark { background-color: #0f172a !important; }
html.dark .bg-dark-2, html.dark .dark\\:bg-dark-2 { background-color: #111827 !important; }
html.dark .post-card { border: 1px solid rgba(56, 189, 248, 0.16); border-radius: 8px; }
html.dark a:hover { color: #38bdf8; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'swiss-brutalist',
    name: '瑞士粗野网格 (Swiss Brutalist)',
    version: '1.1.0',
    author: 'Mereith',
    description: '灵感源自 open-design Brutalism 与瑞士平面网格：硬朗 2px 墨黑描边、硬偏移阴影与朱红强调色。',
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
          description: '灵感源自 open-design Brutalism 与瑞士平面网格：硬朗 2px 墨黑描边、硬偏移阴影与朱红强调色。',
        },
        en: {
          name: 'Swiss Brutalist',
          description:
            'Inspired by open-design Brutalism & Swiss typography: crisp 2px ink borders, hard offset shadows, and vermilion accents.',
        },
        'zh-TW': {
          name: '瑞士粗野網格 (Swiss Brutalist)',
          description: '靈感源自 open-design Brutalism 與瑞士平面網格：硬朗 2px 墨黑描邊、硬偏移陰影與朱紅強調色。',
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
    customCss: `body:not(.dark) { background-color: #f4f4f0; background-image: radial-gradient(rgba(17,17,17,0.08) 1px, transparent 1px); background-size: 20px 20px; }
body:not(.dark) header { border-bottom: 2px solid #111111 !important; box-shadow: none !important; background: #ffffff !important; }
body:not(.dark) .post-card, body:not(.dark) .card-shadow { border: 2px solid #111111 !important; border-radius: 0 !important; box-shadow: 5px 5px 0 #111111 !important; transition: transform 150ms ease, box-shadow 150ms ease; }
body:not(.dark) .post-card:hover { transform: translate(-2px, -2px); box-shadow: 7px 7px 0 var(--vanblog-accent, #e11d48) !important; }
html.dark body { background-color: #111111; }
html.dark header { border-bottom: 2px solid #f4f4f5 !important; }
html.dark .post-card, html.dark .card-shadow { border: 2px solid #e4e4e7 !important; border-radius: 0 !important; box-shadow: 5px 5px 0 var(--vanblog-accent, #fb7185) !important; }
.post-card h1, .post-card h2 { font-weight: 800; letter-spacing: -0.02em; }
.markdown-body a { text-decoration-thickness: 2px; text-underline-offset: 3px; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'atelier-bento',
    name: '工坊便当盒 (Atelier Bento)',
    version: '1.1.0',
    author: 'Mereith',
    description: '灵感源自 open-design Atelier Zero 与 Bento 卡片美学：温润 16px 大圆角、细腻微阴影与柔和石灰色画布。',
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
          description: '灵感源自 open-design Atelier Zero 与 Bento 卡片美学：温润 16px 大圆角、细腻微阴影与柔和石灰色画布。',
        },
        en: {
          name: 'Atelier Bento',
          description:
            'Tactile 16px Bento cards on a warm stone canvas inspired by open-design Atelier Zero & modern product studios.',
        },
        'zh-TW': {
          name: '工坊便當盒 (Atelier Bento)',
          description: '靈感源自 open-design Atelier Zero 與 Bento 卡片美學：溫潤 16px 大圓角、細膩微陰影與柔和石灰色畫布。',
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
    customCss: `body:not(.dark) { background-color: #f5f5f4; }
header { backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); background-color: rgba(255, 255, 255, 0.84) !important; border-bottom: 1px solid rgba(0, 0, 0, 0.06); }
html.dark header { background-color: rgba(24, 24, 27, 0.84) !important; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.post-card, .card-shadow { border-radius: 16px !important; border: 1px solid rgba(0, 0, 0, 0.06); box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04) !important; transition: transform 180ms ease, box-shadow 180ms ease; }
.post-card:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(99, 102, 241, 0.09) !important; }
html.dark .post-card, html.dark .card-shadow { border: 1px solid rgba(255, 255, 255, 0.08); background-color: #18181b !important; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'next-scholar',
    name: '学术经典 (NexT Scholar)',
    version: '1.1.0',
    author: 'Mereith',
    description: '致敬经典 Hexo NexT 主题：标志性顶部 3px 墨线、清爽学术卡片与优雅文章结构，技术博客首选。',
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
          description: '致敬经典 Hexo NexT 主题：标志性顶部 3px 墨线、清爽学术卡片与优雅文章结构，技术博客首选。',
        },
        en: {
          name: 'NexT Scholar',
          description:
            'Paying homage to the iconic Hexo NexT aesthetic: signature 3px top bar, crisp academic cards, and timeless hierarchy.',
        },
        'zh-TW': {
          name: '學術經典 (NexT Scholar)',
          description: '致敬經典 Hexo NexT 主題：標誌性頂部 3px 墨線、清爽學術卡片與優雅文章結構，技術部落格首選。',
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
body:not(.dark) { background-color: #efefef; }
.post-card, .card-shadow { border-radius: 2px !important; box-shadow: 0 2px 2px 0 rgba(0, 0, 0, 0.08), 0 3px 1px -2px rgba(0, 0, 0, 0.06), 0 1px 5px 0 rgba(0, 0, 0, 0.08) !important; }
.markdown-body h2 { border-bottom: 1px dotted #d1d5db; padding-bottom: 0.35rem; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'fluid-glass',
    name: '流光毛玻璃 (Fluid Glass)',
    version: '1.1.0',
    author: 'Mereith',
    description: '致敬 Hexo Fluid 视觉设计：通透毛玻璃导航栏、晴空渐变点缀与柔和景深卡片。',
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
          description: '致敬 Hexo Fluid 视觉设计：通透毛玻璃导航栏、晴空渐变点缀与柔和景深卡片。',
        },
        en: {
          name: 'Fluid Glass',
          description:
            'Inspired by Hexo Fluid: frosted glass navigation, airy sky-indigo accents, and smooth layered depth.',
        },
        'zh-TW': {
          name: '流光毛玻璃 (Fluid Glass)',
          description: '致敬 Hexo Fluid 視覺設計：通透毛玻璃導覽列、晴空漸層點綴與柔和景深卡片。',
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
    customCss: `body:not(.dark) { background: linear-gradient(180deg, #e0f2fe 0%, #f8fafc 280px, #f8fafc 100%); }
html.dark body { background: linear-gradient(180deg, #0c192c 0%, #0f172a 280px, #0f172a 100%); }
header { backdrop-filter: blur(16px) saturate(160%); -webkit-backdrop-filter: blur(16px) saturate(160%); background: rgba(255, 255, 255, 0.72) !important; border-bottom: 1px solid rgba(14, 165, 233, 0.14); }
html.dark header { background: rgba(15, 23, 42, 0.72) !important; border-bottom: 1px solid rgba(56, 189, 248, 0.16); }
.post-card, .card-shadow { border-radius: 14px !important; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06) !important; }
html.dark .post-card, html.dark .card-shadow { background: rgba(30, 41, 59, 0.85) !important; border: 1px solid rgba(148, 163, 184, 0.15); }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'terminal-cyber',
    name: '终端极客 (Terminal Cyber)',
    version: '1.1.0',
    author: 'Mereith',
    description: '融合 open-design Hermes Cyber Terminal 与 Hexo Cactus：等宽代码标题、`>` 提示符与荧光翠绿点缀。',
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
          description: '融合 open-design Hermes Terminal 与 Hexo Cactus：等宽代码标题、`>` 提示符与荧光翠绿点缀。',
        },
        en: {
          name: 'Terminal Cyber',
          description:
            'Merges open-design Hermes Cyber Terminal with Hexo Cactus: monospace headings, prompt markers, and phosphor emerald accents.',
        },
        'zh-TW': {
          name: '終端極客 (Terminal Cyber)',
          description: '融合 open-design Hermes Terminal 與 Hexo Cactus：等寬程式碼標題、`>` 提示符與螢光翠綠點綴。',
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
    customCss: `body:not(.dark) { background-color: #f3f7f5; }
html.dark body { background-color: #090d0c; color: #d1fae5; }
html.dark .post-card, html.dark .card-shadow { background-color: #101715 !important; border: 1px solid rgba(16, 185, 129, 0.28) !important; border-radius: 4px !important; box-shadow: none !important; }
body:not(.dark) .post-card, body:not(.dark) .card-shadow { border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 4px !important; box-shadow: none !important; }
.post-card h1, .post-card h2, .markdown-body h1, .markdown-body h2, .markdown-body h3 { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; }
.markdown-body h2::before { content: "> "; color: var(--vanblog-accent, #10b981); }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'nordic-calm',
    name: '北欧霜雪 (Nordic Calm)',
    version: '1.1.0',
    author: 'Mereith',
    description: '基于经典 Nord 极光色板：日间雪原冷白配冰川蓝，夜间极夜灰蓝，久读不累。',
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
          description: '基于经典 Nord 极光色板：日间雪原冷白配冰川蓝，夜间极夜灰蓝，久读不累。',
        },
        en: {
          name: 'Nordic Calm',
          description:
            'Crafted with the Nord arctic palette — Snow Storm & Frost by day, Polar Night by dark — built for effortless long reading.',
        },
        'zh-TW': {
          name: '北歐霜雪 (Nordic Calm)',
          description: '基於經典 Nord 極光色板：日間雪原冷白配冰川藍，夜間極夜灰藍，久讀不累。',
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
    customCss: `body:not(.dark) { background-color: #eceff4; color: #2e3440; }
body:not(.dark) .post-card, body:not(.dark) .card-shadow { background-color: #f8fafc !important; border: 1px solid #d8dee9; border-radius: 10px; box-shadow: 0 2px 10px rgba(46, 52, 64, 0.05) !important; }
html.dark body { background-color: #242933; color: #e5e9f0; }
html.dark header { background-color: #2e3440 !important; border-bottom: 1px solid #3b4252; }
html.dark .post-card, html.dark .card-shadow { background-color: #2e3440 !important; border: 1px solid #3b4252; border-radius: 10px; }
.markdown-body blockquote { border-left: 3px solid var(--vanblog-accent, #5e81ac); }`,
    customHead: '',
    customScript: '',
  },
];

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
    for (const rawSeed of BUILTIN_THEMES) {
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
      const found = existing.find((t) => t.themeId === seed.themeId);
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
          (found.manifest as any)?.layout?.shell !== seed.manifest.layout.shell;
        if (needsMetadataSync) {
          await this.themeModel.updateOne(
            { themeId: seed.themeId },
            {
              author: seed.author,
              version: seed.version,
              manifest: {
                ...(found.manifest || {}),
                ...seed.manifest,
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
    return this.themeModel.findOne({ themeId: 'default' }).exec();
  }

  compileThemeCss(theme: any): string {
    if (!theme) return '';
    const chunks: string[] = [];
    const cfg = theme.config || {};
    if (cfg.accentColor) {
      chunks.push(`:root { --vanblog-accent: ${String(cfg.accentColor).replace(/[;{}<>]/g, '')}; }`);
    }
    if (cfg.fontFamily) {
      chunks.push(
        `.markdown-body { font-family: ${String(cfg.fontFamily).replace(/[;{}<>]/g, '')}; }`,
      );
    }
    if (cfg.centeredLayout) {
      chunks.push(
        `@media (min-width: 1024px) { .vanblog-main-grid { max-width: 820px; margin-left: auto; margin-right: auto; } }`,
      );
    }
    if (cfg.codeTheme === 'tokyo-night') {
      chunks.push(
        `pre code.hljs { background: #1a1b26 !important; color: #c0caf5 !important; }`,
      );
    } else if (cfg.codeTheme === 'atom-one-dark') {
      chunks.push(
        `pre code.hljs { background: #282c34 !important; color: #abb2bf !important; }`,
      );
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
        name: 'VanBlog 默认主题',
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
