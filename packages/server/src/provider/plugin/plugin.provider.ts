import { BadRequestException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as vm from 'node:vm';
import axios from 'axios';
import { PluginDocument } from 'src/scheme/plugin.schema';
import { ISRProvider } from '../isr/isr.provider';

export type PluginHookName =
  | 'beforeCreateArticle'
  | 'afterCreateArticle'
  | 'beforeUpdateArticle'
  | 'afterUpdateArticle'
  | 'afterDeleteArticle'
  | 'afterComment'
  | 'onSiteBoot'
  | 'onBackup';

function safeJson(obj: any): string {
  return JSON.stringify(obj ?? {}).replace(/</g, '\\u003c');
}

export const BUILTIN_PLUGINS = [
  {
    pluginId: 'vanblog-seo-jsonld',
    name: 'SEO 结构化数据 (JSON-LD)',
    version: '1.1.0',
    author: 'Mereith',
    description: '自动为前台文章与站点注入 Schema.org BlogPosting JSON-LD 结构化数据，提升搜索引擎索引质量。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'seo',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: 'SEO 结构化数据 (JSON-LD)',
          description: '自动为前台文章与站点注入 Schema.org BlogPosting JSON-LD 结构化数据，提升搜索引擎索引质量。',
        },
        en: {
          name: 'SEO JSON-LD Structured Data',
          description:
            'Automatically injects Schema.org BlogPosting & WebSite JSON-LD metadata to improve search engine indexing.',
        },
        'zh-TW': {
          name: 'SEO 結構化資料 (JSON-LD)',
          description: '自動為前台文章與網站注入 Schema.org BlogPosting JSON-LD 結構化資料，提升搜尋引擎收錄品質。',
        },
      },
      configSchema: [
        {
          key: 'enableArticleJsonLd',
          label: '开启文章 JSON-LD',
          labelEn: 'Enable Article JSON-LD',
          labelTw: '開啟文章 JSON-LD',
          type: 'boolean',
          default: true,
        },
      ],
    },
    config: { enableArticleJsonLd: true },
    script: '',
  },
  {
    pluginId: 'vanblog-reading-time',
    name: '阅读时长估算增强',
    version: '1.1.0',
    author: 'Mereith',
    description: '根据中英文字数与代码块计算预计阅读时间，在前台文章页自动展示多语言阅读提示条。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '阅读时长估算增强',
          description: '根据中英文字数与代码块计算预计阅读时间，在前台文章页自动展示多语言阅读提示条。',
        },
        en: {
          name: 'Reading Time Estimator',
          description:
            'Calculates estimated reading time and word count for CJK & Latin posts with an auto-localized badge.',
        },
        'zh-TW': {
          name: '閱讀時長估算增強',
          description: '依據中英文字數計算預計閱讀時間，在前台文章頁自動顯示多語系閱讀提示。',
        },
      },
      configSchema: [
        {
          key: 'wordsPerMinute',
          label: '每分钟阅读字数',
          labelEn: 'Words Per Minute',
          labelTw: '每分鐘閱讀字數',
          type: 'number',
          default: 300,
        },
      ],
    },
    config: { wordsPerMinute: 300 },
    script: '',
  },
  {
    pluginId: 'vanblog-reading-progress',
    name: '文章阅读进度条',
    version: '1.1.0',
    author: 'Mereith',
    description: '在页面顶部显示丝滑的滚动阅读进度条，支持自定义强调色与高度。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '文章阅读进度条',
          description: '在页面顶部显示丝滑的滚动阅读进度条，支持自定义强调色与高度。',
        },
        en: {
          name: 'Reading Progress Bar',
          description: 'Displays a smooth scroll-linked reading progress indicator pinned to the top of the viewport.',
        },
        'zh-TW': {
          name: '文章閱讀進度條',
          description: '在頁面頂部顯示滑順的捲動閱讀進度條，支援自訂強調色與高度。',
        },
      },
      configSchema: [
        {
          key: 'color',
          label: '进度条颜色',
          labelEn: 'Bar Color',
          labelTw: '進度條顏色',
          type: 'string',
          default: '#2563eb',
        },
        {
          key: 'height',
          label: '进度条高度 (px)',
          labelEn: 'Bar Height (px)',
          labelTw: '進度條高度 (px)',
          type: 'number',
          default: 3,
        },
      ],
    },
    config: { color: '#2563eb', height: 3 },
    script: '',
  },
  {
    pluginId: 'vanblog-image-lightbox',
    name: '文章图片灯箱放大',
    version: '1.1.0',
    author: 'Mereith',
    description: '点击文章正文中的任意图片即可全屏高清预览，支持 ESC 键与点击空白关闭。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '文章图片灯箱放大',
          description: '点击文章正文中的任意图片即可全屏高清预览，支持 ESC 键与点击空白关闭。',
        },
        en: {
          name: 'Image Zoom Lightbox',
          description: 'Click any image inside an article to inspect it full-screen with ESC and backdrop dismiss.',
        },
        'zh-TW': {
          name: '文章圖片燈箱放大',
          description: '點擊文章正文中的任意圖片即可全螢幕高清預覽，支援 ESC 鍵與點擊空白關閉。',
        },
      },
      configSchema: [
        {
          key: 'showCaption',
          label: '显示图片 alt 说明文字',
          labelEn: 'Show Image Alt Caption',
          labelTw: '顯示圖片 alt 說明文字',
          type: 'boolean',
          default: true,
        },
      ],
    },
    config: { showCaption: true },
    script: '',
  },
  {
    pluginId: 'vanblog-external-links',
    name: '外链安全增强',
    version: '1.1.0',
    author: 'Mereith',
    description: '自动为文章正文中的外部链接添加新窗口打开与安全 rel 属性。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '外链安全增强',
          description: '自动为文章正文中的外部链接添加新窗口打开与安全 rel 属性。',
        },
        en: {
          name: 'Safe External Links',
          description: 'Automatically opens external links in a new tab with rel="noopener noreferrer nofollow".',
        },
        'zh-TW': {
          name: '外連安全增強',
          description: '自動為文章正文中的外部連結加上新分頁開啟與安全 rel 屬性。',
        },
      },
      configSchema: [
        {
          key: 'openInNewTab',
          label: '外链默认新标签页打开',
          labelEn: 'Open External Links in New Tab',
          labelTw: '外連預設在新分頁開啟',
          type: 'boolean',
          default: true,
        },
      ],
    },
    config: { openInNewTab: true },
    script: '',
  },
  {
    pluginId: 'vanblog-announcement-bar',
    name: '顶部双语公告栏',
    version: '1.1.0',
    author: 'Mereith',
    description: '在博客顶部展示可关闭的站点公告条，支持中英文双语内容自动随访客语言切换。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'interaction',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '顶部双语公告栏',
          description: '在博客顶部展示可关闭的站点公告条，支持中英文双语内容自动随访客语言切换。',
        },
        en: {
          name: 'Top Announcement Banner',
          description:
            'Dismissible top announcement bar with bilingual copy that automatically tracks the visitor locale.',
        },
        'zh-TW': {
          name: '頂部雙語公告欄',
          description: '在部落格頂部顯示可關閉的網站公告條，支援中英文內容隨訪客語系自動切換。',
        },
      },
      configSchema: [
        {
          key: 'textZh',
          label: '中文公告内容',
          labelEn: 'Announcement Text (Chinese)',
          labelTw: '中文公告內容',
          type: 'string',
          default: '欢迎来到本站！现已支持多语言、主题市场与插件系统。',
        },
        {
          key: 'textEn',
          label: '英文公告内容',
          labelEn: 'Announcement Text (English)',
          labelTw: '英文公告內容',
          type: 'string',
          default: 'Welcome! Now powered by VanBlog v1.1 with full i18n, Theme & Plugin Marketplaces.',
        },
        {
          key: 'linkUrl',
          label: '跳转链接（选填）',
          labelEn: 'Link URL (Optional)',
          labelTw: '跳轉連結（選填）',
          type: 'string',
          default: '',
        },
        {
          key: 'bgColor',
          label: '背景颜色',
          labelEn: 'Background Color',
          labelTw: '背景顏色',
          type: 'string',
          default: '#1e293b',
        },
      ],
    },
    config: {
      textZh: '欢迎来到本站！现已支持多语言、主题市场与插件系统。',
      textEn: 'Welcome! Now powered by VanBlog v1.1 with full i18n, Theme & Plugin Marketplaces.',
      linkUrl: '',
      bgColor: '#1e293b',
    },
    script: '',
  },
  {
    pluginId: 'vanblog-copy-copyright',
    name: '复制文本附带版权声明',
    version: '1.1.0',
    author: 'Mereith',
    description: '当读者复制较长文章段落时，自动在剪贴板末尾附带当前语言版本的原文出处链接。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'interaction',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '复制文本附带版权声明',
          description: '当读者复制较长文章段落时，自动在剪贴板末尾附带当前语言版本的原文出处链接。',
        },
        en: {
          name: 'Copy Attribution Footer',
          description: 'Appends a localized source permalink when readers copy excerpts longer than the threshold.',
        },
        'zh-TW': {
          name: '複製文字附帶版權聲明',
          description: '當讀者複製較長文章段落時，自動在剪貼簿尾端附帶當前語系的原文出處連結。',
        },
      },
      configSchema: [
        {
          key: 'minLength',
          label: '触发附带的最少字符数',
          labelEn: 'Minimum Copied Characters',
          labelTw: '觸發附帶的最少字元數',
          type: 'number',
          default: 80,
        },
      ],
    },
    config: { minLength: 80 },
    script: '',
  },
  {
    pluginId: 'vanblog-rss-footer',
    name: '文末 RSS / 订阅卡片',
    version: '1.1.0',
    author: 'Mereith',
    description: '在每篇文章正文末尾自动渲染精美的双语订阅引导卡片，支持指向 RSS Feed 或 Newsletter。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'interaction',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '文末 RSS / 订阅卡片',
          description: '在每篇文章正文末尾自动渲染精美的双语订阅引导卡片，支持指向 RSS Feed 或 Newsletter。',
        },
        en: {
          name: 'Article Footer Subscribe Card',
          description: 'Renders a localized RSS / Newsletter call-to-action card at the bottom of every post.',
        },
        'zh-TW': {
          name: '文末 RSS / 訂閱卡片',
          description: '在每篇文章正文結尾自動呈現精美的雙語訂閱引導卡片，支援指向 RSS Feed 或電子報。',
        },
      },
      configSchema: [
        {
          key: 'textZh',
          label: '中文提示语',
          labelEn: 'Prompt (Chinese)',
          labelTw: '中文提示語',
          type: 'string',
          default: '喜欢这篇文章？订阅 RSS 获取后续更新。',
        },
        {
          key: 'textEn',
          label: '英文提示语',
          labelEn: 'Prompt (English)',
          labelTw: '英文提示語',
          type: 'string',
          default: 'Enjoyed this post? Subscribe via RSS to stay updated.',
        },
        {
          key: 'linkUrl',
          label: '订阅链接',
          labelEn: 'Subscription URL',
          labelTw: '訂閱連結',
          type: 'string',
          default: '/feed.xml',
        },
      ],
    },
    config: {
      textZh: '喜欢这篇文章？订阅 RSS 获取后续更新。',
      textEn: 'Enjoyed this post? Subscribe via RSS to stay updated.',
      linkUrl: '/feed.xml',
    },
    script: '',
  },
  {
    pluginId: 'vanblog-ai-summary-card',
    name: '文章智能导读卡片',
    version: '1.1.0',
    author: 'Mereith',
    description: '在文章顶部生成可折叠的结构化导读卡片，自动提炼核心摘要与章节脉络（支持多语言切换）。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'ai',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '文章智能导读卡片',
          description: '在文章顶部生成可折叠的结构化导读卡片，自动提炼核心摘要与章节脉络（支持多语言切换）。',
        },
        en: {
          name: 'Smart Article Overview Card',
          description:
            'Renders a collapsible top summary card extracting key sections and opening takeaways in the visitor locale.',
        },
        'zh-TW': {
          name: '文章智慧導讀卡片',
          description: '在文章頂部產生可收合的結構化導讀卡片，自動提煉核心摘要與章節脈絡。',
        },
      },
      configSchema: [
        {
          key: 'maxTopics',
          label: '最多提取小节数',
          labelEn: 'Max Highlighted Headings',
          labelTw: '最多擷取小節數',
          type: 'number',
          default: 5,
        },
      ],
    },
    config: { maxTopics: 5 },
    script: '',
  },
  {
    pluginId: 'vanblog-sitemap-ping',
    name: 'IndexNow 搜索引擎即时推送',
    version: '1.1.0',
    author: 'Mereith',
    description: '发布或更新文章时自动调用 IndexNow / 自定义推送接口通知 Bing、Yandex 等搜索引擎加速收录。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'seo',
      hooks: ['afterCreateArticle', 'afterUpdateArticle'],
      frontendSlots: [],
      i18n: {
        'zh-CN': {
          name: 'IndexNow 搜索引擎即时推送',
          description: '发布或更新文章时自动调用 IndexNow / 自定义推送接口通知搜索引擎加速收录。',
        },
        en: {
          name: 'IndexNow Search Engine Ping',
          description: 'Pings IndexNow or a custom endpoint whenever a post is published or updated for faster indexing.',
        },
        'zh-TW': {
          name: 'IndexNow 搜尋引擎即時推送',
          description: '發佈或更新文章時自動呼叫 IndexNow 通知搜尋引擎加速收錄。',
        },
      },
      configSchema: [
        {
          key: 'siteHost',
          label: '站点域名 (如 blog.example.com)',
          labelEn: 'Site Host (e.g. blog.example.com)',
          labelTw: '網站網域 (如 blog.example.com)',
          type: 'string',
          default: '',
        },
        {
          key: 'indexNowKey',
          label: 'IndexNow Key',
          labelEn: 'IndexNow Key',
          labelTw: 'IndexNow Key',
          type: 'string',
          default: '',
        },
        {
          key: 'endpointUrl',
          label: '推送接口 URL',
          labelEn: 'Endpoint URL',
          labelTw: '推送介面 URL',
          type: 'string',
          default: 'https://api.indexnow.org/indexnow',
        },
      ],
    },
    config: { siteHost: '', indexNowKey: '', endpointUrl: 'https://api.indexnow.org/indexnow' },
    script: '',
  },
  {
    pluginId: 'vanblog-auto-backup',
    name: '定时自动备份',
    version: '1.1.0',
    author: 'Mereith',
    description: '每日定时将站点数据自动备份到静态目录 /app/static/backups，并按保留份数自动清理旧备份。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'ops',
      hooks: ['onBackup'],
      frontendSlots: [],
      i18n: {
        'zh-CN': {
          name: '定时自动备份',
          description: '每日定时将站点数据自动备份到静态目录 /app/static/backups，并按保留份数自动清理旧备份。',
        },
        en: {
          name: 'Scheduled Auto Backup',
          description: 'Exports daily backups to /app/static/backups and automatically rotates older archives.',
        },
        'zh-TW': {
          name: '定時自動備份',
          description: '每日定時將網站資料備份至 /app/static/backups，並依保留份數自動清理舊備份。',
        },
      },
      configSchema: [
        {
          key: 'maxKeep',
          label: '最多保留备份份数',
          labelEn: 'Max Backups to Keep',
          labelTw: '最多保留備份份數',
          type: 'number',
          default: 7,
        },
        {
          key: 'hour',
          label: '每日备份小时 (0-23)',
          labelEn: 'Daily Backup Hour (0-23)',
          labelTw: '每日備份小時 (0-23)',
          type: 'number',
          default: 3,
        },
      ],
    },
    config: { maxKeep: 7, hour: 3 },
    script: '',
  },
  {
    pluginId: 'vanblog-webhook-notifier',
    name: '多渠道消息推送 (Webhook)',
    version: '1.1.0',
    author: 'Mereith',
    description: '发表文章或收到新评论时，向自定义 Webhook（支持飞书、钉钉、Slack、Discord、Bark、Telegram）发送实时通知。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'ops',
      hooks: ['afterCreateArticle', 'afterComment'],
      frontendSlots: [],
      i18n: {
        'zh-CN': {
          name: '多渠道消息推送 (Webhook)',
          description: '发表文章或收到新评论时，向自定义 Webhook（支持飞书、钉钉、Slack、Discord、Bark、Telegram）发送实时通知。',
        },
        en: {
          name: 'Webhook Notifier',
          description:
            'Sends real-time JSON notifications to Slack, Discord, Feishu, DingTalk, Bark, or Telegram on new posts and comments.',
        },
        'zh-TW': {
          name: '多管道訊息推送 (Webhook)',
          description: '發表文章或收到新評論時，向自訂 Webhook 發送即時通知。',
        },
      },
      configSchema: [
        {
          key: 'webhookUrl',
          label: 'Webhook URL',
          labelEn: 'Webhook URL',
          labelTw: 'Webhook URL',
          type: 'string',
          default: '',
        },
        {
          key: 'notifyOnArticle',
          label: '发布文章时推送',
          labelEn: 'Notify on Article Publish',
          labelTw: '發佈文章時推送',
          type: 'boolean',
          default: true,
        },
        {
          key: 'notifyOnComment',
          label: '收到评论时推送',
          labelEn: 'Notify on New Comment',
          labelTw: '收到評論時推送',
          type: 'boolean',
          default: true,
        },
      ],
    },
    config: { webhookUrl: '', notifyOnArticle: true, notifyOnComment: true },
    script: '',
  },
];

@Injectable()
export class PluginProvider {
  private readonly logger = new Logger(PluginProvider.name);

  constructor(
    @InjectModel('Plugin') private readonly pluginModel: Model<PluginDocument>,
    @Optional() private readonly isrProvider?: ISRProvider,
  ) {}

  async ensureBuiltinPlugins() {
    const existing = await this.pluginModel.find({}).exec();
    for (const seed of BUILTIN_PLUGINS) {
      const found = existing.find((p) => p.pluginId === seed.pluginId);
      if (!found) {
        await this.pluginModel.create({
          ...seed,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      } else {
        const needsMetadataSync =
          found.author === 'VanBlog Team' ||
          found.version !== seed.version ||
          !(found.manifest as any)?.i18n;
        if (needsMetadataSync) {
          await this.pluginModel.updateOne(
            { pluginId: seed.pluginId },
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

  async listPlugins() {
    await this.ensureBuiltinPlugins();
    return this.pluginModel.find({}).sort({ builtin: -1, createdAt: 1 }).exec();
  }

  async getPlugin(pluginId: string) {
    await this.ensureBuiltinPlugins();
    return this.pluginModel.findOne({ pluginId }).exec();
  }

  async updatePlugin(
    pluginId: string,
    patch: {
      enabled?: boolean;
      config?: Record<string, any>;
      script?: string;
      manifest?: Record<string, any>;
      name?: string;
      description?: string;
    },
  ) {
    await this.ensureBuiltinPlugins();
    const target = await this.pluginModel.findOne({ pluginId }).exec();
    if (!target) {
      throw new NotFoundException(`插件 ${pluginId} 不存在`);
    }
    const update: Record<string, any> = { updatedAt: new Date() };
    if (typeof patch.enabled === 'boolean') update.enabled = patch.enabled;
    if (patch.config !== undefined) update.config = { ...(target.config || {}), ...patch.config };
    if (patch.script !== undefined) update.script = patch.script;
    if (patch.manifest !== undefined) update.manifest = { ...(target.manifest || {}), ...patch.manifest };
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.description !== undefined) update.description = patch.description;

    await this.pluginModel.updateOne({ pluginId }, update);
    if (this.isrProvider) {
      this.isrProvider.activeAll(`更新插件 ${target.name} 状态/配置触发增量渲染`);
    }
    return this.pluginModel.findOne({ pluginId }).exec();
  }

  async installCustomPlugin(dto: {
    pluginId: string;
    name: string;
    version?: string;
    author?: string;
    description?: string;
    manifest?: Record<string, any>;
    config?: Record<string, any>;
    script?: string;
    enabled?: boolean;
  }) {
    const pluginId = String(dto.pluginId || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '');
    if (!pluginId) {
      throw new BadRequestException('pluginId 仅支持字母、数字、连字符和下划线');
    }
    const exists = await this.pluginModel.findOne({ pluginId }).exec();
    if (exists) {
      throw new BadRequestException(`插件 ID "${pluginId}" 已存在`);
    }
    const created = await this.pluginModel.create({
      pluginId,
      name: dto.name || pluginId,
      version: dto.version || '1.0.0',
      author: dto.author || 'Custom',
      description: dto.description || '',
      enabled: Boolean(dto.enabled),
      builtin: false,
      manifest: dto.manifest || { hooks: [], frontendSlots: [] },
      config: dto.config || {},
      script: dto.script || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    if (created.enabled && this.isrProvider) {
      this.isrProvider.activeAll(`安装并启用插件 ${created.name} 触发增量渲染`);
    }
    return created;
  }

  async deletePlugin(pluginId: string) {
    const target = await this.pluginModel.findOne({ pluginId }).exec();
    if (!target) throw new NotFoundException(`插件 ${pluginId} 不存在`);
    if (target.builtin) throw new BadRequestException('内置插件不可删除，可关闭禁用');
    await this.pluginModel.deleteOne({ pluginId });
    if (target.enabled && this.isrProvider) {
      this.isrProvider.activeAll(`删除插件 ${target.name} 触发增量渲染`);
    }
    return { deleted: true };
  }

  private renderBuiltinPluginRuntimeScript(plugin: any): string | null {
    const cfg = plugin.config || {};
    switch (plugin.pluginId) {
      case 'vanblog-seo-jsonld': {
        if (cfg.enableArticleJsonLd === false) return null;
        return `<script data-vanblog-plugin="vanblog-seo-jsonld">(()=>{try{var id='vanblog-jsonld-script';var old=document.getElementById(id);if(old)old.remove();var isPost=/^\\/post\\//.test(location.pathname);var h1=document.querySelector('h1');var desc=document.querySelector('meta[name="description"]');var data=isPost?{'@context':'https://schema.org','@type':'BlogPosting',headline:(h1&&h1.textContent)||document.title,url:location.href,inLanguage:document.documentElement.lang||'zh-CN',description:desc?desc.getAttribute('content'):''}:{'@context':'https://schema.org','@type':'WebSite',name:document.title,url:location.origin,inLanguage:document.documentElement.lang||'zh-CN'};var s=document.createElement('script');s.id=id;s.type='application/ld+json';s.textContent=JSON.stringify(data);document.head.appendChild(s);}catch(e){}})();</script>`;
      }
      case 'vanblog-reading-progress': {
        const color = String(cfg.color || '#2563eb').replace(/[^#a-zA-Z0-9(),.\s%-]/g, '');
        const height = Math.max(1, Math.min(10, Number(cfg.height) || 3));
        return `<script data-vanblog-plugin="vanblog-reading-progress">(()=>{var id='vanblog-reading-progress-bar';var bar=document.getElementById(id);if(!bar){bar=document.createElement('div');bar.id=id;bar.setAttribute('data-vanblog-plugin','reading-progress');bar.style.cssText='position:fixed;top:0;left:0;height:${height}px;width:0%;z-index:9999;pointer-events:none;transition:width 80ms linear;background:${color};';document.body.appendChild(bar);}var update=()=>{var d=document.documentElement;var h=d.scrollHeight-d.clientHeight;var pct=h>0?Math.min(100,Math.max(0,(window.scrollY/h)*100)):0;bar.style.width=pct+'%';};if(!window.__vbProgBound){window.__vbProgBound=true;window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update,{passive:true});}update();})();</script>`;
      }
      case 'vanblog-reading-time': {
        const wpm = Math.max(100, Math.min(1500, Number(cfg.wordsPerMinute) || 300));
        return `<script data-vanblog-plugin="vanblog-reading-time">(()=>{var render=()=>{if(!/^\\/post\\//.test(location.pathname))return;var body=document.querySelector('.markdown-body');if(!body)return;var text=(body.textContent||'').trim();var cjk=(text.match(/[\\u4e00-\\u9fff]/g)||[]).length;var latin=(text.replace(/[\\u4e00-\\u9fff]/g,' ').trim().split(/\\s+/).filter(Boolean)).length;var words=cjk+latin;var mins=Math.max(1,Math.ceil(words/${wpm}));var loc=window.__VANBLOG_LOCALE__||document.documentElement.lang||'zh-CN';var label=loc==='en'?('~'+mins+' min read · '+words+' words'):loc==='zh-TW'?('預計閱讀 '+mins+' 分鐘 · 約 '+words+' 字'):('预计阅读 '+mins+' 分钟 · 约 '+words+' 字');var id='vanblog-reading-time-badge';var el=document.getElementById(id);if(!el){el=document.createElement('div');el.id=id;el.setAttribute('data-vanblog-plugin','reading-time');el.style.cssText='display:inline-flex;align-items:center;gap:6px;margin-bottom:12px;padding:3px 10px;border-radius:999px;font-size:12px;background:rgba(128,128,128,0.1);color:inherit;opacity:0.8;';body.parentNode&&body.parentNode.insertBefore(el,body);}el.textContent='⏱ '+label;};render();if(!window.__vbRtBound){window.__vbRtBound=true;window.addEventListener('vanblog:locale-change',render);}})();</script>`;
      }
      case 'vanblog-external-links': {
        if (cfg.openInNewTab === false) return null;
        return `<script data-vanblog-plugin="vanblog-external-links">(()=>{document.querySelectorAll('.markdown-body a[href]').forEach((a)=>{try{var u=new URL(a.href,location.href);if(u.origin!==location.origin&&(u.protocol==='http:'||u.protocol==='https:')){a.target='_blank';a.rel='noopener noreferrer nofollow';}}catch(e){}});})();</script>`;
      }
      case 'vanblog-image-lightbox': {
        const showCaption = cfg.showCaption !== false;
        return `<script data-vanblog-plugin="vanblog-image-lightbox">(()=>{if(window.__vbLightboxBound)return;window.__vbLightboxBound=true;var overlay=null;var close=()=>{if(overlay){overlay.remove();overlay=null;}};document.addEventListener('keydown',(e)=>{if(e.key==='Escape')close();});document.addEventListener('click',(e)=>{var img=e.target&&e.target.closest?e.target.closest('.markdown-body img'):null;if(!img)return;e.preventDefault();close();overlay=document.createElement('div');overlay.setAttribute('data-vanblog-plugin','image-lightbox');overlay.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.86);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;cursor:zoom-out;';var big=document.createElement('img');big.src=img.currentSrc||img.src;big.alt=img.alt||'';big.style.cssText='max-width:92vw;max-height:84vh;object-fit:contain;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,0.5);';overlay.appendChild(big);if(${showCaption ? 'true' : 'false'}&&img.alt){var cap=document.createElement('div');cap.textContent=img.alt;cap.style.cssText='margin-top:12px;color:#e5e7eb;font-size:13px;';overlay.appendChild(cap);}overlay.addEventListener('click',close);document.body.appendChild(overlay);});})();</script>`;
      }
      case 'vanblog-announcement-bar': {
        const data = safeJson({
          textZh: cfg.textZh || '',
          textEn: cfg.textEn || cfg.textZh || '',
          linkUrl: cfg.linkUrl || '',
          bgColor: cfg.bgColor || '#1e293b',
        });
        return `<script data-vanblog-plugin="vanblog-announcement-bar">(()=>{var cfg=${data};var KEY='vanblog_announcement_dismissed';if(sessionStorage.getItem(KEY)==='1')return;var render=()=>{var id='vanblog-announcement-bar';var el=document.getElementById(id);var loc=window.__VANBLOG_LOCALE__||document.documentElement.lang||'zh-CN';var txt=loc==='en'?(cfg.textEn||cfg.textZh):(cfg.textZh||cfg.textEn);if(!txt)return;if(!el){el=document.createElement('div');el.id=id;el.setAttribute('data-vanblog-plugin','announcement-bar');el.style.cssText='position:relative;z-index:55;display:flex;align-items:center;justify-content:center;gap:12px;padding:8px 36px;font-size:13px;color:#fff;text-align:center;background:'+cfg.bgColor+';';document.body.insertBefore(el,document.body.firstChild);}el.innerHTML='';if(cfg.linkUrl){var a=document.createElement('a');a.href=cfg.linkUrl;a.textContent=txt;a.style.cssText='color:#fff;text-decoration:underline;text-underline-offset:3px;';el.appendChild(a);}else{var s=document.createElement('span');s.textContent=txt;el.appendChild(s);}var btn=document.createElement('button');btn.type='button';btn.textContent='×';btn.setAttribute('aria-label','Close');btn.style.cssText='position:absolute;right:12px;background:transparent;border:none;color:#cbd5e1;font-size:16px;cursor:pointer;';btn.onclick=()=>{sessionStorage.setItem(KEY,'1');el.remove();};el.appendChild(btn);};render();if(!window.__vbAnnBound){window.__vbAnnBound=true;window.addEventListener('vanblog:locale-change',render);}})();</script>`;
      }
      case 'vanblog-copy-copyright': {
        const minLen = Math.max(10, Number(cfg.minLength) || 80);
        return `<script data-vanblog-plugin="vanblog-copy-copyright">(()=>{if(window.__vbCopyBound)return;window.__vbCopyBound=true;document.addEventListener('copy',(e)=>{var sel=window.getSelection?String(window.getSelection()):'';if(sel.length<${minLen})return;var loc=window.__VANBLOG_LOCALE__||document.documentElement.lang||'zh-CN';var suffix=loc==='en'?('\\n\\n---\\nSource: '+location.href):('\\n\\n---\\n原文链接：'+location.href);if(e.clipboardData){e.clipboardData.setData('text/plain',sel+suffix);e.preventDefault();}});})();</script>`;
      }
      case 'vanblog-rss-footer': {
        const data = safeJson({
          textZh: cfg.textZh || '喜欢这篇文章？订阅 RSS 获取后续更新。',
          textEn: cfg.textEn || 'Enjoyed this post? Subscribe via RSS to stay updated.',
          linkUrl: cfg.linkUrl || '/feed.xml',
        });
        return `<script data-vanblog-plugin="vanblog-rss-footer">(()=>{var cfg=${data};var render=()=>{if(!/^\\/post\\//.test(location.pathname))return;var body=document.querySelector('.markdown-body');if(!body)return;var id='vanblog-rss-footer-card';var el=document.getElementById(id);if(!el){el=document.createElement('div');el.id=id;el.setAttribute('data-vanblog-plugin','rss-footer');el.style.cssText='margin-top:24px;padding:14px 18px;border-radius:10px;border:1px solid rgba(128,128,128,0.22);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;font-size:14px;';body.insertAdjacentElement('afterend',el);}var loc=window.__VANBLOG_LOCALE__||document.documentElement.lang||'zh-CN';var msg=loc==='en'?cfg.textEn:cfg.textZh;var btnLabel=loc==='en'?'Subscribe RSS':'订阅 RSS';el.innerHTML='';var span=document.createElement('span');span.textContent='📡 '+msg;var a=document.createElement('a');a.href=cfg.linkUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent=btnLabel;a.style.cssText='padding:5px 14px;border-radius:6px;background:#2563eb;color:#fff;font-size:13px;text-decoration:none;font-weight:500;';el.appendChild(span);el.appendChild(a);};render();if(!window.__vbRssBound){window.__vbRssBound=true;window.addEventListener('vanblog:locale-change',render);}})();</script>`;
      }
      case 'vanblog-ai-summary-card': {
        const maxTopics = Math.max(2, Math.min(10, Number(cfg.maxTopics) || 5));
        return `<script data-vanblog-plugin="vanblog-ai-summary-card">(()=>{var render=()=>{if(!/^\\/post\\//.test(location.pathname))return;var body=document.querySelector('.markdown-body');if(!body)return;var headings=Array.from(body.querySelectorAll('h2, h3')).map(h=>(h.textContent||'').trim()).filter(Boolean).slice(0,${maxTopics});var firstP=body.querySelector('p');var intro=firstP?(firstP.textContent||'').trim().slice(0,140):'';if(!headings.length&&!intro)return;var id='vanblog-ai-summary-card';var el=document.getElementById(id);if(!el){el=document.createElement('details');el.id=id;el.open=true;el.setAttribute('data-vanblog-plugin','ai-summary-card');el.style.cssText='margin-bottom:16px;padding:12px 16px;border-radius:10px;border:1px solid rgba(99,102,241,0.28);background:rgba(99,102,241,0.06);font-size:13.5px;';body.parentNode&&body.parentNode.insertBefore(el,body);}var loc=window.__VANBLOG_LOCALE__||document.documentElement.lang||'zh-CN';var title=loc==='en'?'✨ Quick Article Overview':loc==='zh-TW'?'✨ 文章快速導讀':'✨ 文章快速导读';el.innerHTML='';var sum=document.createElement('summary');sum.textContent=title;sum.style.cssText='cursor:pointer;font-weight:600;';el.appendChild(sum);if(intro){var p=document.createElement('p');p.textContent=intro+(intro.length>=140?'...':'');p.style.cssText='margin:8px 0 4px;opacity:0.85;';el.appendChild(p);}if(headings.length){var ul=document.createElement('ul');ul.style.cssText='margin:6px 0 0;padding-left:18px;';headings.forEach(h=>{var li=document.createElement('li');li.textContent=h;ul.appendChild(li);});el.appendChild(ul);}};render();if(!window.__vbAiSumBound){window.__vbAiSumBound=true;window.addEventListener('vanblog:locale-change',render);}})();</script>`;
      }
      default:
        return null;
    }
  }

  async getPublicFrontendSlots() {
    const plugins = await this.listPlugins();
    const enabled = plugins.filter((p) => p.enabled);
    const slots = {
      head: [] as string[],
      bodyEnd: [] as string[],
      articleBottom: [] as string[],
      sidebar: [] as string[],
      activePlugins: enabled.map((p) => ({
        pluginId: p.pluginId,
        name: p.name,
        config: p.config || {},
      })),
    };

    for (const p of enabled) {
      const m = p.manifest || {};
      if (typeof m.headHtml === 'string' && m.headHtml.trim()) {
        slots.head.push(m.headHtml);
      }
      if (typeof m.bodyEndHtml === 'string' && m.bodyEndHtml.trim()) {
        slots.bodyEnd.push(m.bodyEndHtml);
      }
      if (typeof m.articleBottomHtml === 'string' && m.articleBottomHtml.trim()) {
        slots.articleBottom.push(m.articleBottomHtml);
      }
      if (typeof m.sidebarHtml === 'string' && m.sidebarHtml.trim()) {
        slots.sidebar.push(m.sidebarHtml);
      }
      const builtinSnippet = this.renderBuiltinPluginRuntimeScript(p);
      if (builtinSnippet) {
        slots.bodyEnd.push(builtinSnippet);
      }
    }
    return slots;
  }

  async runHook(hook: PluginHookName, payload: Record<string, any> = {}) {
    const plugins = await this.listPlugins();
    const enabled = plugins.filter((p) => p.enabled);
    const results: Array<{ pluginId: string; status: 'ok' | 'error'; output?: any; error?: string }> = [];

    for (const plugin of enabled) {
      const hooks: string[] = Array.isArray(plugin.manifest?.hooks) ? plugin.manifest.hooks : [];
      if (!hooks.includes(hook)) continue;

      try {
        if (plugin.pluginId === 'vanblog-webhook-notifier') {
          const url = String(plugin.config?.webhookUrl || '').trim();
          const shouldSend =
            url &&
            ((hook === 'afterCreateArticle' && plugin.config?.notifyOnArticle !== false) ||
              (hook === 'afterComment' && plugin.config?.notifyOnComment !== false));
          if (shouldSend) {
            await axios.post(
              url,
              { event: hook, data: payload, timestamp: new Date().toISOString() },
              { timeout: 5000 },
            );
          }
          results.push({
            pluginId: plugin.pluginId,
            status: 'ok',
            output: { sent: Boolean(shouldSend) },
          });
          continue;
        }

        if (plugin.pluginId === 'vanblog-sitemap-ping') {
          const host = String(plugin.config?.siteHost || '').trim();
          const key = String(plugin.config?.indexNowKey || '').trim();
          const endpoint = String(
            plugin.config?.endpointUrl || 'https://api.indexnow.org/indexnow',
          ).trim();
          const shouldPing = Boolean(host && key && endpoint);
          if (shouldPing) {
            const articlePath = payload?.pathname || payload?.id || '';
            const postUrl = articlePath ? `https://${host}/post/${articlePath}` : `https://${host}/`;
            await axios.post(
              endpoint,
              { host, key, urlList: [postUrl] },
              { timeout: 5000 },
            );
          }
          results.push({
            pluginId: plugin.pluginId,
            status: 'ok',
            output: { pinged: shouldPing },
          });
          continue;
        }

        if (plugin.script && plugin.script.trim()) {
          const logs: string[] = [];
          const sandbox = {
            hook,
            payload: JSON.parse(JSON.stringify(payload || {})),
            config: JSON.parse(JSON.stringify(plugin.config || {})),
            console: {
              log: (...args: any[]) => logs.push(args.map(String).join(' ')),
              error: (...args: any[]) => logs.push(args.map(String).join(' ')),
            },
            result: null as any,
          };
          const wrapped = `(async () => { ${plugin.script} })()`;
          const out = await vm.runInNewContext(wrapped, sandbox, { timeout: 3000 });
          results.push({
            pluginId: plugin.pluginId,
            status: 'ok',
            output: out ?? sandbox.result ?? { logs },
          });
        }
      } catch (err: any) {
        this.logger.warn(`Plugin ${plugin.pluginId} hook ${hook} failed: ${err?.message}`);
        results.push({
          pluginId: plugin.pluginId,
          status: 'error',
          error: String(err?.message || err),
        });
      }
    }
    return results;
  }
}
