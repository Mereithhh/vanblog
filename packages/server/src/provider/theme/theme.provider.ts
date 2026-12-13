import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ThemeDocument } from 'src/scheme/theme.schema';
import { ISRProvider } from '../isr/isr.provider';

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

export const BUILTIN_THEMES: BuiltinThemeSeed[] = [
  {
    themeId: 'default',
    name: 'VanBlog 默认主题',
    version: '1.0.0',
    author: 'Mereith',
    description: 'VanBlog 经典默认主题，极致简洁与快速加载，100% 保持原版视觉体验。',
    active: true,
    builtin: true,
    manifest: {
      previewColor: '#2563eb',
      supportsDark: true,
      configSchema: [
        { key: 'centeredLayout', label: '居中单栏布局', type: 'boolean', default: false },
        { key: 'codeTheme', label: '代码块高亮风格', type: 'select', options: ['default', 'github', 'atom-one-dark', 'tokyo-night'], default: 'default' },
        { key: 'fontFamily', label: '自定义正文字体', type: 'string', default: '' },
        { key: 'accentColor', label: '主题强调色', type: 'string', default: '' },
        { key: 'rendererUrl', label: '外部自定义前端渲染器地址（可选）', type: 'string', default: '' },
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
    themeId: 'editorial-serif',
    name: '书卷阅读 (Editorial)',
    version: '1.0.0',
    author: 'Mereith',
    description: '温和纸感背景与衬线排版，适合长文阅读与技术专栏写作。',
    active: false,
    builtin: true,
    manifest: {
      previewColor: '#8b5e34',
      supportsDark: true,
      configSchema: [
        { key: 'centeredLayout', label: '居中单栏布局', type: 'boolean', default: false },
        { key: 'codeTheme', label: '代码块高亮风格', type: 'select', options: ['default', 'github', 'atom-one-dark', 'tokyo-night'], default: 'github' },
        { key: 'fontFamily', label: '自定义正文字体', type: 'string', default: '"Noto Serif SC", Georgia, serif' },
        { key: 'accentColor', label: '主题强调色', type: 'string', default: '#8b5e34' },
      ],
    },
    config: {
      centeredLayout: false,
      codeTheme: 'github',
      fontFamily: '"Noto Serif SC", Georgia, serif',
      accentColor: '#8b5e34',
    },
    customCss: `body:not(.dark) { background-color: #faf7f2; }
.markdown-body { font-family: "Noto Serif SC", Georgia, "Times New Roman", serif; line-height: 1.85; }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'minimal-mono',
    name: '极简主义 (Minimal)',
    version: '1.0.0',
    author: 'Mereith',
    description: '去装饰化的黑白极简风格，突出文字本身。',
    active: false,
    builtin: true,
    manifest: {
      previewColor: '#111827',
      supportsDark: true,
      configSchema: [
        { key: 'centeredLayout', label: '居中单栏布局', type: 'boolean', default: true },
        { key: 'codeTheme', label: '代码块高亮风格', type: 'select', options: ['default', 'github', 'atom-one-dark', 'tokyo-night'], default: 'default' },
      ],
    },
    config: {
      centeredLayout: true,
      codeTheme: 'default',
    },
    customCss: `.card-shadow { box-shadow: none !important; border: 1px solid rgba(128,128,128,0.18); }`,
    customHead: '',
    customScript: '',
  },
  {
    themeId: 'midnight-ocean',
    name: '深海夜色 (Midnight Ocean)',
    version: '1.0.0',
    author: 'Mereith',
    description: '针对暗黑模式深度调优的深蓝微光配色。',
    active: false,
    builtin: true,
    manifest: {
      previewColor: '#0284c7',
      supportsDark: true,
      configSchema: [
        { key: 'centeredLayout', label: '居中单栏布局', type: 'boolean', default: false },
        { key: 'codeTheme', label: '代码块高亮风格', type: 'select', options: ['default', 'github', 'atom-one-dark', 'tokyo-night'], default: 'tokyo-night' },
        { key: 'accentColor', label: '主题强调色', type: 'string', default: '#38bdf8' },
      ],
    },
    config: {
      centeredLayout: false,
      codeTheme: 'tokyo-night',
      accentColor: '#38bdf8',
    },
    customCss: `html.dark body { background-color: #0b1120; }
html.dark .bg-dark-2, html.dark .dark\\:bg-dark-2 { background-color: #111827 !important; }`,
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
    for (const seed of BUILTIN_THEMES) {
      const found = existing.find((t) => t.themeId === seed.themeId);
      if (!found) {
        await this.themeModel.create({
          ...seed,
          active: hasAnyActive ? false : seed.active,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      } else if (found.author === 'VanBlog Team') {
        await this.themeModel.updateOne(
          { themeId: seed.themeId },
          { author: seed.author, updatedAt: new Date() },
        );
      }
    }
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
      return { themeId: 'default', name: 'VanBlog 默认主题', config: {}, compiledCss: '', customHead: '', customScript: '' };
    }
    return {
      themeId: theme.themeId,
      name: theme.name,
      version: theme.version,
      config: theme.config || {},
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

  async deleteTheme(themeId: string) {
    const target = await this.themeModel.findOne({ themeId }).exec();
    if (!target) {
      throw new NotFoundException(`主题 ${themeId} 不存在`);
    }
    if (target.builtin) {
      throw new BadRequestException('内置主题不可删除');
    }
    if (target.active) {
      await this.activateTheme('default');
    }
    await this.themeModel.deleteOne({ themeId });
    return { deleted: true };
  }
}
