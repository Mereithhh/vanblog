import { BadRequestException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as vm from 'node:vm';
import axios from 'axios';
import { PluginDocument } from 'src/scheme/plugin.schema';
import { Article } from 'src/scheme/article.schema';
import { CategoryDocument } from 'src/scheme/category.schema';
import { isArticleProtected, withoutArticleSecrets } from 'src/utils/articleAccess';
import { isRobotWebhook, mergeWebhookSettings, postNotificationWebhook } from 'src/utils/notificationWebhook';
import { MetaProvider } from '../meta/meta.provider';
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

// Omit tokens and endpoints instead of overwriting them in partial config updates.
export function publicPluginConfig(plugin: Pick<PluginDocument, 'pluginId' | 'config'>) {
  const config = { ...plugin.config };
  if (plugin.pluginId === 'vanblog-webhook-notifier') {
    delete config.webhookUrl;
    delete config.webhookSecret;
    delete config.webhookKeyword;
  }
  if (plugin.pluginId === 'vanblog-sitemap-ping') {
    delete config.indexNowKey;
    delete config.endpointUrl;
  }
  return config;
}

export const BUILTIN_PLUGINS = [
  {
    pluginId: 'vanblog-seo-jsonld',
    name: '给搜索引擎的文章信息',
    version: '1.1.0',
    author: 'Mereith',
    description: '把标题、作者和发布时间写成搜索引擎能读取的格式（JSON-LD）。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'seo',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '给搜索引擎的文章信息',
          description: '把标题、作者和发布时间写成搜索引擎能读取的格式（JSON-LD）。',
        },
        en: {
          name: 'Article details for search engines',
          description: 'Provide the title, author and publication date in a format search engines can read (JSON-LD).',
        },
        'zh-TW': {
          name: '給搜尋引擎的文章資訊',
          description: '用搜尋引擎能讀取的格式提供標題、作者和發佈時間（JSON-LD）。',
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
    name: '预计阅读时间',
    version: '1.1.0',
    author: 'Mereith',
    description: '在文章开头显示字数和读完大约需要的时间。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '预计阅读时间',
          description: '在文章开头显示字数和读完大约需要的时间。',
        },
        en: {
          name: 'Reading time',
          description: 'Show a word count and estimated reading time above each post.',
        },
        'zh-TW': {
          name: '預計閱讀時間',
          description: '在文章開頭顯示字數和預計閱讀時間。',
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
    name: '阅读进度条',
    version: '1.1.0',
    author: 'Mereith',
    description: '在页顶显示读到哪里了。可以调整颜色和粗细。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '阅读进度条',
          description: '在页顶显示读到哪里了。可以调整颜色和粗细。',
        },
        en: {
          name: 'Reading progress',
          description: 'Show how far readers have scrolled. Choose the bar color and thickness.',
        },
        'zh-TW': {
          name: '閱讀進度條',
          description: '在頁首顯示閱讀進度，可以調整顏色和粗細。',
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
    name: '点击图片放大',
    version: '1.1.0',
    author: 'Mereith',
    description: '点开正文图片查看大图。按 Esc 或点空白处关闭。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '点击图片放大',
          description: '点开正文图片查看大图。按 Esc 或点空白处关闭。',
        },
        en: {
          name: 'Enlarge images',
          description: 'Open a larger view of a photo. Press Esc or click outside it to close.',
        },
        'zh-TW': {
          name: '點圖放大',
          description: '點開文章圖片看大圖，按 Esc 或點空白處關閉。',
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
    name: '新窗口打开外部链接',
    version: '1.1.0',
    author: 'Mereith',
    description: '读者点开其他网站时，保留当前文章的阅读位置。',
    enabled: true,
    builtin: true,
    manifest: {
      category: 'reading',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '新窗口打开外部链接',
          description: '读者点开其他网站时，保留当前文章的阅读位置。',
        },
        en: {
          name: 'Open external links in a new tab',
          description: 'Keep the article open when a reader follows a link to another site.',
        },
        'zh-TW': {
          name: '在新分頁開啟外部連結',
          description: '讀者前往其他網站時，保留目前文章的閱讀位置。',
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
    name: '顶部公告',
    version: '1.1.0',
    author: 'Mereith',
    description: '在页顶放一条读者可以关闭的通知，可分别填写中文和英文。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'interaction',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '顶部公告',
          description: '在页顶放一条读者可以关闭的通知，可分别填写中文和英文。',
        },
        en: {
          name: 'Site announcement',
          description: 'Post a dismissible notice at the top of your blog in Chinese and English.',
        },
        'zh-TW': {
          name: '頁首公告',
          description: '在頁首顯示可關閉的公告，可分別填寫中文與英文。',
        },
      },
      configSchema: [
        {
          key: 'textZh',
          label: '中文公告内容',
          labelEn: 'Announcement Text (Chinese)',
          labelTw: '中文公告內容',
          type: 'string',
          default: '欢迎来我的博客！',
        },
        {
          key: 'textEn',
          label: '英文公告内容',
          labelEn: 'Announcement Text (English)',
          labelTw: '英文公告內容',
          type: 'string',
          default: 'Welcome to my blog!',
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
      textZh: '欢迎来我的博客！',
      textEn: 'Welcome to my blog!',
      linkUrl: '',
      bgColor: '#1e293b',
    },
    script: '',
  },
  {
    pluginId: 'vanblog-copy-copyright',
    name: '复制时附上出处',
    version: '1.1.0',
    author: 'Mereith',
    description: '读者复制一段较长的文字时，在末尾附上原文链接。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'interaction',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '复制时附上出处',
          description: '读者复制一段较长的文字时，在末尾附上原文链接。',
        },
        en: {
          name: 'Include a source link',
          description: 'Append a link to the original post when readers copy a long passage.',
        },
        'zh-TW': {
          name: '複製時附上出處',
          description: '讀者複製較長的段落時，在文末附上原文連結。',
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
    name: '文末订阅入口',
    version: '1.1.0',
    author: 'Mereith',
    description: '在文章末尾放上 RSS 或邮件订阅链接。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'interaction',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '文末订阅入口',
          description: '在文章末尾放上 RSS 或邮件订阅链接。',
        },
        en: {
          name: 'Subscribe after reading',
          description: 'Add an RSS or newsletter link at the end of a post.',
        },
        'zh-TW': {
          name: '文末訂閱入口',
          description: '在文章末尾加上 RSS 或電子報訂閱連結。',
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
    name: '文章导读',
    version: '1.1.0',
    author: 'Mereith',
    description: '在文首显示可以收起的摘要和章节列表。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'ai',
      hooks: [],
      frontendSlots: ['bodyEnd'],
      i18n: {
        'zh-CN': {
          name: '文章导读',
          description: '在文首显示可以收起的摘要和章节列表。',
        },
        en: {
          name: 'Post overview',
          description: 'Show a collapsible summary and chapter list above the article.',
        },
        'zh-TW': {
          name: '文章導讀',
          description: '在文首顯示可以收合的摘要和章節列表。',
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
    name: '通知搜索引擎有新文章',
    version: '1.1.0',
    author: 'Mereith',
    description: '发布或修改文章后，通知支持 IndexNow 的搜索引擎。是否收录由搜索引擎决定。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'seo',
      hooks: ['afterCreateArticle', 'afterUpdateArticle'],
      frontendSlots: [],
      i18n: {
        'zh-CN': {
          name: '通知搜索引擎有新文章',
          description: '发布或修改文章后，通知支持 IndexNow 的搜索引擎。是否收录由搜索引擎决定。',
        },
        en: {
          name: 'Notify search engines',
          description: 'Tell search engines that support IndexNow when you publish or edit a post. Indexing is up to each search engine.',
        },
        'zh-TW': {
          name: '通知搜尋引擎有新文章',
          description: '發佈或修改文章時通知支援 IndexNow 的搜尋引擎。是否收錄由搜尋引擎決定。',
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
    name: '定时备份',
    version: '1.1.0',
    author: 'Mereith',
    description: '每天备份站点数据，按设置保留最近几份备份。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'ops',
      hooks: ['onBackup'],
      frontendSlots: [],
      i18n: {
        'zh-CN': {
          name: '定时备份',
          description: '每天备份站点数据，按设置保留最近几份备份。',
        },
        en: {
          name: 'Scheduled backups',
          description: 'Back up site data daily and choose how many recent copies to keep.',
        },
        'zh-TW': {
          name: '定時備份',
          description: '每天備份網站資料，自訂保留的備份份數。',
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
    name: '新文章和评论通知',
    version: '1.2.0',
    author: 'Mereith',
    description: '发布文章或收到评论时，向指定的通知地址（Webhook）发送消息。',
    enabled: false,
    builtin: true,
    manifest: {
      category: 'ops',
      hooks: ['afterCreateArticle', 'afterComment'],
      frontendSlots: [],
      i18n: {
        'zh-CN': {
          name: '新文章和评论通知',
          description: '发布文章或收到评论时，向指定的通知地址（Webhook）发送消息。',
        },
        en: {
          name: 'Post and comment alerts',
          description: 'Send a message to your webhook when a post goes live or a comment arrives.',
        },
        'zh-TW': {
          name: '新文章與留言通知',
          description: '發佈文章或收到留言時，傳送訊息到設定的通知網址（Webhook）。',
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
        { key: 'webhookProvider', label: '消息格式', labelEn: 'Message format', labelTw: '訊息格式', type: 'string', default: 'auto' },
        { key: 'webhookKeyword', label: '关键词', labelEn: 'Keyword', labelTw: '關鍵字', type: 'string', default: 'VanBlog' },
        { key: 'webhookSecret', label: '加签密钥', labelEn: 'Signing secret', labelTw: '簽章密鑰', type: 'password', default: '' },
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
    config: { webhookUrl: '', webhookProvider: 'auto', notifyOnArticle: true, notifyOnComment: true },
    script: '',
  },
];

@Injectable()
export class PluginProvider {
  private readonly logger = new Logger(PluginProvider.name);

  constructor(
    @InjectModel('Plugin') private readonly pluginModel: Model<PluginDocument>,
    @Optional() private readonly isrProvider?: ISRProvider,
    @Optional() @InjectModel('Category') private readonly categoryModel?: Model<CategoryDocument>,
    @Optional() private readonly metaProvider?: MetaProvider,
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
    if (patch.config !== undefined) {
      update.config = pluginId === 'vanblog-webhook-notifier'
        ? mergeWebhookSettings(target.config, patch.config, 'webhookUrl')
        : { ...(target.config || {}), ...patch.config };
    }
    if (patch.script !== undefined) update.script = patch.script;
    if (patch.manifest !== undefined)
      update.manifest = { ...(target.manifest || {}), ...patch.manifest };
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
        config: publicPluginConfig(p),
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

  articlePublished(article: Article) {
    this.runHook('afterCreateArticle', { article }).catch(() =>
      this.logger.warn('Failed to dispatch article publish hooks'),
    );
  }

  backupCompleted(source: 'scheduled' | 'manual', articleCount: number, commentCount: number) {
    this.runHook('onBackup', {
      source,
      articleCount,
      commentCount,
      completedAt: new Date().toISOString(),
    }).catch(() => this.logger.warn('Failed to dispatch backup hooks'));
  }

  async runHook(hook: PluginHookName, payload: Record<string, any> = {}, target?: PluginDocument, commentRobotUrl?: string) {
    const plugins = target ? [target] : await this.listPlugins();
    const enabled = plugins.filter((p) => p.enabled);
    const results: Array<{
      pluginId: string;
      status: 'ok' | 'error';
      output?: any;
      error?: string;
    }> = [];

    for (const plugin of enabled) {
      const hooks: string[] = Array.isArray(plugin.manifest?.hooks) ? plugin.manifest.hooks : [];
      if (!hooks.includes(hook)) continue;

      try {
        if (plugin.pluginId === 'vanblog-webhook-notifier') {
          const url = String(plugin.config?.webhookUrl || '').trim();
          const shouldSend =
            url &&
            !(url === commentRobotUrl && isRobotWebhook(url, plugin.config?.webhookProvider)) &&
            ((hook === 'afterCreateArticle' && plugin.config?.notifyOnArticle !== false) ||
              (hook === 'afterComment' && plugin.config?.notifyOnComment !== false));
          if (shouldSend) {
            const data = payload.article
              ? { ...payload, article: withoutArticleSecrets(payload.article, true) }
              : payload;
            const site = await this.metaProvider?.getSiteInfo().catch(() => null);
            const category = payload.article?.category
              ? await this.categoryModel?.findOne({ name: payload.article.category }).exec()
              : null;
            const allowLink = !category?.hidden && !isArticleProtected(payload.article, category);
            await postNotificationWebhook(url, {
              event: hook,
              data,
              timestamp: new Date().toISOString(),
            }, plugin.config, allowLink ? site?.baseUrl : undefined);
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
          const article = payload.article ?? payload;
          const articlePath = String(article.pathname || '').trim() || article.id;
          const category = article.category
            ? await this.categoryModel?.findOne({ name: article.category }).exec()
            : null;
          const shouldPing = Boolean(
            host &&
            key &&
            endpoint &&
            articlePath &&
            !article.hidden &&
            !article.deleted &&
            !category?.hidden &&
            !isArticleProtected(article, category),
          );
          if (shouldPing) {
            const postUrl = new URL(`/post/${articlePath}`, `https://${host}`).href;
            await axios.post(endpoint, { host, key, urlList: [postUrl] }, { timeout: 5000 });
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
