import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as vm from 'node:vm';
import axios from 'axios';
import { PluginDocument } from 'src/scheme/plugin.schema';

export type PluginHookName =
  | 'beforeCreateArticle'
  | 'afterCreateArticle'
  | 'beforeUpdateArticle'
  | 'afterUpdateArticle'
  | 'afterDeleteArticle'
  | 'afterComment'
  | 'onSiteBoot'
  | 'onBackup';

export const BUILTIN_PLUGINS = [
  {
    pluginId: 'vanblog-seo-jsonld',
    name: 'SEO 结构化数据 (JSON-LD)',
    version: '1.0.0',
    author: 'Mereith',
    description: '自动为前台文章页面注入 Schema.org BlogPosting JSON-LD 结构化数据，提升搜索引擎索引质量。',
    enabled: true,
    builtin: true,
    manifest: {
      hooks: [],
      frontendSlots: ['head'],
      configSchema: [
        { key: 'enableArticleJsonLd', label: '开启文章 JSON-LD', type: 'boolean', default: true },
      ],
    },
    config: { enableArticleJsonLd: true },
    script: '',
  },
  {
    pluginId: 'vanblog-reading-time',
    name: '阅读时长估算增强',
    version: '1.0.0',
    author: 'Mereith',
    description: '根据中英文字数与代码块数量计算预计阅读时间，在前台文章页展示阅读提示。',
    enabled: true,
    builtin: true,
    manifest: {
      hooks: [],
      frontendSlots: ['articleMeta'],
      configSchema: [
        { key: 'wordsPerMinute', label: '每分钟阅读字数', type: 'number', default: 300 },
      ],
    },
    config: { wordsPerMinute: 300 },
    script: '',
  },
  {
    pluginId: 'vanblog-auto-backup',
    name: '定时自动备份',
    version: '1.0.0',
    author: 'Mereith',
    description: '每日定时将站点数据自动备份到静态目录 /app/static/backups，并按保留份数自动清理旧备份。',
    enabled: false,
    builtin: true,
    manifest: {
      hooks: ['onBackup'],
      frontendSlots: [],
      configSchema: [
        { key: 'maxKeep', label: '最多保留备份份数', type: 'number', default: 7 },
        { key: 'hour', label: '每日备份小时 (0-23)', type: 'number', default: 3 },
      ],
    },
    config: { maxKeep: 7, hour: 3 },
    script: '',
  },
  {
    pluginId: 'vanblog-webhook-notifier',
    name: '多渠道消息推送 (Webhook)',
    version: '1.0.0',
    author: 'Mereith',
    description: '发表文章或收到新评论时，向自定义 Webhook（支持飞书、钉钉、Bark、Telegram 机器人）发送实时通知。',
    enabled: false,
    builtin: true,
    manifest: {
      hooks: ['afterCreateArticle', 'afterComment'],
      frontendSlots: [],
      configSchema: [
        { key: 'webhookUrl', label: 'Webhook URL', type: 'string', default: '' },
        { key: 'notifyOnArticle', label: '发布文章时推送', type: 'boolean', default: true },
        { key: 'notifyOnComment', label: '收到评论时推送', type: 'boolean', default: true },
      ],
    },
    config: { webhookUrl: '', notifyOnArticle: true, notifyOnComment: true },
    script: '',
  },
  {
    pluginId: 'vanblog-external-links',
    name: '外链安全增强',
    version: '1.0.0',
    author: 'Mereith',
    description: '自动为文章正文中的外部链接添加新窗口打开与安全 rel 属性。',
    enabled: true,
    builtin: true,
    manifest: {
      hooks: [],
      frontendSlots: ['bodyEnd'],
      configSchema: [
        { key: 'openInNewTab', label: '外链默认新标签页打开', type: 'boolean', default: true },
      ],
    },
    config: { openInNewTab: true },
    script: '',
  },
];

@Injectable()
export class PluginProvider {
  private readonly logger = new Logger(PluginProvider.name);

  constructor(@InjectModel('Plugin') private readonly pluginModel: Model<PluginDocument>) {}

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
      } else if (found.author === 'VanBlog Team') {
        await this.pluginModel.updateOne(
          { pluginId: seed.pluginId },
          { author: seed.author, updatedAt: new Date() },
        );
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
    return this.pluginModel.create({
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
  }

  async deletePlugin(pluginId: string) {
    const target = await this.pluginModel.findOne({ pluginId }).exec();
    if (!target) throw new NotFoundException(`插件 ${pluginId} 不存在`);
    if (target.builtin) throw new BadRequestException('内置插件不可删除，可关闭禁用');
    await this.pluginModel.deleteOne({ pluginId });
    return { deleted: true };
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
            await axios.post(url, { event: hook, data: payload, timestamp: new Date().toISOString() }, { timeout: 5000 });
          }
          results.push({ pluginId: plugin.pluginId, status: 'ok', output: { sent: Boolean(shouldSend) } });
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
          results.push({ pluginId: plugin.pluginId, status: 'ok', output: out ?? sandbox.result ?? { logs } });
        }
      } catch (err: any) {
        this.logger.warn(`Plugin ${plugin.pluginId} hook ${hook} failed: ${err?.message}`);
        results.push({ pluginId: plugin.pluginId, status: 'error', error: String(err?.message || err) });
      }
    }
    return results;
  }
}
