import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { discoverModels, modelBase, ModelError, requestText } from './ai-connection';
import { SettingDocument } from 'src/scheme/setting.schema';

export interface ExternalMcpServerConfig {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  headers?: Record<string, string>;
  readOnly?: boolean;
}

export interface CustomAgentSkill {
  id: string;
  name: string;
  description?: string;
  prompt: string;
}

function credentialScope(url: URL) {
  let path = url.pathname.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  if (url.origin === 'https://api.deepseek.com' && path === '/v1') path = '';
  return url.origin + path + url.search;
}

export type AiProfile = Pick<AiSetting, 'baseUrl' | 'apiKey' | 'model'> & { id: string; name: string };
type Usage = 'editing' | 'writing' | 'metadata' | 'agent';

export function forUsage(setting: AiSetting, usage: Usage): AiSetting {
  const id = setting.routes?.[usage];
  if (!id) return setting;
  const profile = setting.profiles?.find(p => p.id === id);
  if (!profile) throw new BadRequestException('该用途的模型已删除，请重新选择');
  return { ...setting, baseUrl: profile.baseUrl, apiKey: profile.apiKey, model: profile.model };
}

export interface AiSetting {
  profiles?: AiProfile[];
  routes?: Partial<Record<Usage, string>>;
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  systemPrompt?: string;
  mcpServers?: ExternalMcpServerConfig[];
  customSkills?: CustomAgentSkill[];
}

export type AiPolishAction =
  | 'polish'
  | 'grammar'
  | 'expand'
  | 'concise'
  | 'summary'
  | 'tags'
  | 'title'
  | 'translate'
  | 'custom';

const MASKED_PLACEHOLDER = '********';

const DEFAULT_AI_SETTING: AiSetting = {
  enabled: false,
  baseUrl: 'https://api.deepseek.com',
  apiKey: '',
  model: 'deepseek-flash',
  temperature: 0.4,
  systemPrompt: '',
  mcpServers: [],
  customSkills: [],
};

const SENSITIVE_HEADER_RE = /^(authorization|x-api-key|api-key|token|cookie|x-auth-token)$/i;

function maskMcpServers(servers: ExternalMcpServerConfig[] = []): ExternalMcpServerConfig[] {
  return servers.map((s) => {
    const maskedHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(s.headers || {})) {
      if (SENSITIVE_HEADER_RE.test(k) && v) {
        maskedHeaders[k] =
          v.length > 12 ? `${v.slice(0, 6)}${MASKED_PLACEHOLDER}${v.slice(-4)}` : MASKED_PLACEHOLDER;
      } else {
        maskedHeaders[k] = v;
      }
    }
    return { ...s, headers: maskedHeaders };
  });
}

function sanitizeMcpServers(
  incoming: ExternalMcpServerConfig[] | undefined,
  existing: ExternalMcpServerConfig[] = [],
): ExternalMcpServerConfig[] {
  if (!Array.isArray(incoming)) return existing;
  const prevById = new Map(existing.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const out: ExternalMcpServerConfig[] = [];
  for (let i = 0; i < incoming.length && out.length < 20; i++) {
    const item = incoming[i];
    if (!item || !String(item.url || '').trim()) continue;
    const rawId = String(item.id || item.name || `mcp_${i + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24);
    let id = rawId || `mcp_${i + 1}`;
    while (seen.has(id)) id = `${id}_${i + 1}`.slice(0, 24);
    seen.add(id);

    const prev = prevById.get(id);
    const mergedHeaders: Record<string, string> = {};
    if (item.headers && typeof item.headers === 'object') {
      for (const [hk, hv] of Object.entries(item.headers)) {
        const key = String(hk || '').trim();
        const val = String(hv ?? '').trim();
        if (!key || !val) continue;
        if (val.includes(MASKED_PLACEHOLDER) && prev?.headers?.[key]) {
          mergedHeaders[key] = prev.headers[key];
        } else {
          mergedHeaders[key] = val;
        }
      }
    }

    out.push({
      id,
      name: String(item.name || id).trim().slice(0, 48),
      url: String(item.url).trim(),
      enabled: item.enabled !== false,
      headers: mergedHeaders,
      readOnly: Boolean(item.readOnly),
    });
  }
  return out;
}

function sanitizeCustomSkills(
  incoming: CustomAgentSkill[] | undefined,
  existing: CustomAgentSkill[] = [],
): CustomAgentSkill[] {
  if (!Array.isArray(incoming)) return existing;
  const seen = new Set<string>();
  const out: CustomAgentSkill[] = [];
  for (let i = 0; i < incoming.length && out.length < 20; i++) {
    const item = incoming[i];
    if (!item || !String(item.name || '').trim() || !String(item.prompt || '').trim()) continue;
    const rawId = String(item.id || `custom_${i + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .slice(0, 32);
    let id = rawId.startsWith('custom_') ? rawId : `custom_${rawId || i + 1}`;
    while (seen.has(id)) id = `${id}_${i + 1}`.slice(0, 32);
    seen.add(id);
    out.push({
      id,
      name: String(item.name).trim().slice(0, 40),
      description: String(item.description || '').trim().slice(0, 160),
      prompt: String(item.prompt).trim().slice(0, 4000),
    });
  }
  return out;
}

const ACTION_PROMPTS: Record<AiPolishAction, string> = {
  polish:
    '你是专业的技术博客编辑。请润色以下 Markdown 文章，使其逻辑更清晰、表达更流畅自然、修正错别字和病句。必须严格保留原有的 Markdown 格式、代码块、公式、链接、图片和 <!-- more --> 标记。直接输出润色后的 Markdown 正文，不要附加解释。',
  grammar:
    '你是文字校对编辑。请只修正以下 Markdown 文本中的错别字、标点错误和明显病句，尽量保持原句风格不变，严格保留所有 Markdown 语法与代码块。直接输出修正后的 Markdown 正文。',
  expand:
    '你是资深技术作者。请在不偏离原意的前提下，适度扩写和补充以下 Markdown 文本的细节、例子或解释，使内容更充实。严格保留原有 Markdown 结构。直接输出扩写后的正文。',
  concise:
    '你是资深编辑。请精简压缩以下 Markdown 文本，去除冗余表达，保留核心观点、代码示例与关键事实。直接输出精简后的 Markdown 正文。',
  summary:
    '请为以下博客文章生成一段 80~150 字的高质量中文摘要（适合作为导语放在文章开头）。直接输出摘要段落，不要加前缀。',
  tags:
    '请根据以下博客文章内容，推荐 3~6 个精准的中文或英文标签。仅返回一个 JSON 字符串数组，例如 ["Node.js", "SQLite", "架构设计"]，不要输出其他任何内容。',
  title:
    '请根据以下博客文章内容，提供 5 个更有吸引力且准确简洁的标题建议，每行一个，使用 1. 2. 3. 编号。',
  translate:
    '如果以下内容主要是中文，请将其翻译为地道流畅的英文技术博客；如果是英文，请翻译为地道流畅的中文技术博客。严格保留 Markdown 格式与代码块不翻译。直接输出译文。',
  custom:
    '你是专业的博客写作助手，请严格遵循用户的自定义指令处理以下 Markdown 文本，并保持 Markdown 格式完整。',
};

@Injectable()
export class AiProvider {
  constructor(@InjectModel('Setting') private readonly settingModel: Model<SettingDocument>) {}

  async getSetting(maskKey = true): Promise<AiSetting> {
    const doc = await this.settingModel.findOne({ type: 'ai' }).exec();
    // Never route a legacy OpenAI credential to the new default provider.
    const legacy = (doc?.value as Partial<AiSetting>)?.apiKey
      ? { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' } : {};
    const merged: AiSetting = {
      ...DEFAULT_AI_SETTING,
      ...legacy,
      ...((doc?.value as any) || {}),
      mcpServers: Array.isArray((doc?.value as any)?.mcpServers)
        ? (doc?.value as any).mcpServers
        : [],
      customSkills: Array.isArray((doc?.value as any)?.customSkills)
        ? (doc?.value as any).customSkills
        : [],
    };
    if (maskKey) {
      return {
        ...merged,
        profiles: (merged.profiles || []).map(p => ({ ...p, apiKey: p.apiKey ? MASKED_PLACEHOLDER : '' })),
        apiKey: merged.apiKey
          ? merged.apiKey.length > 8
            ? `${merged.apiKey.slice(0, 4)}${MASKED_PLACEHOLDER}${merged.apiKey.slice(-4)}`
            : MASKED_PLACEHOLDER
          : '',
        mcpServers: maskMcpServers(merged.mcpServers),
      };
    }
    return merged;
  }

  private connection(current: Pick<AiSetting, "model" | "baseUrl" | "apiKey">, input: Partial<AiSetting>) {
    const base = modelBase(input.baseUrl ?? current.baseUrl);
    const model = String(input.model ?? current.model).trim();
    const provided = input.apiKey === undefined ? undefined : String(input.apiKey || '').trim();
    let apiKey = provided;
    if (provided === undefined || provided.includes(MASKED_PLACEHOLDER)) {
      // Allow the two documented DeepSeek paths, but keep gateway tenants isolated.
      if (current.apiKey && credentialScope(base) !== credentialScope(modelBase(current.baseUrl))) {
        throw new BadRequestException('服务地址已改变，请填写新服务的 API Key');
      }
      apiKey = current.apiKey;
    }
    return { baseUrl: base.search ? base.href : base.href.replace(/\/+$/, ''), apiKey, model };
  }

  async updateSetting(input: Partial<AiSetting>): Promise<AiSetting> {
    const current = await this.getSetting(false);
    const profiles = input.profiles ?? current.profiles ?? [];
    if (!Array.isArray(profiles) || profiles.length > 30) throw new BadRequestException('最多保存 30 个附加模型');
    const ids = new Set<string>();
    const cleaned = profiles.map(p => {
      if (!p || typeof p.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(p.id) || ids.has(p.id)) {
        throw new BadRequestException('模型编号无效或重复');
      }
      ids.add(p.id);
      const prev = current.profiles?.find(old => old.id === p.id);
      const connection = this.connection(prev || DEFAULT_AI_SETTING, p);
      if (!connection.model || !connection.apiKey) throw new BadRequestException('请补全附加模型的名称和密钥');
      return { ...connection, id: p.id, name: String(p.name || '').trim().slice(0, 60) };
    });
    const routes: AiSetting['routes'] = {};
    for (const usage of ['editing', 'writing', 'metadata', 'agent'] as const) {
      const id = (input.routes ?? current.routes)?.[usage];
      if (!id) continue;
      if (!ids.has(id)) throw new BadRequestException('请检查各用途选择的模型');
      routes[usage] = id;
    }
    const next: AiSetting = {
      profiles: cleaned, routes,
      enabled: input.enabled !== undefined ? Boolean(input.enabled) : current.enabled,
      ...this.connection(current, input),
      temperature:
        input.temperature !== undefined
          ? Math.min(2, Math.max(0, Number(input.temperature)))
          : current.temperature,
      systemPrompt:
        input.systemPrompt !== undefined ? String(input.systemPrompt) : current.systemPrompt || '',
      mcpServers: sanitizeMcpServers(input.mcpServers, current.mcpServers || []),
      customSkills: sanitizeCustomSkills(input.customSkills, current.customSkills || []),
    };

    if (next.enabled && (!next.apiKey || !next.model)) {
      throw new BadRequestException('请填写模型名称和 API Key 后再开启 AI 服务');
    }
    const existing = await this.settingModel.findOne({ type: 'ai' }).exec();
    if (existing) {
      await this.settingModel.updateOne({ type: 'ai' }, { value: next });
    } else {
      await this.settingModel.create({ type: 'ai', value: next });
    }
    return this.getSetting(true);
  }

  async probeSetting(override: Partial<AiSetting> & { profileId?: string } = {}) {
    const saved = await this.getSetting(false);
    const prev = override.profileId ? saved.profiles?.find(p => p.id === override.profileId) : saved;
    return { ...DEFAULT_AI_SETTING, ...this.connection(prev || DEFAULT_AI_SETTING, override) };
  }

  async models(input: Partial<AiSetting> & { profileId?: string }) {
    const cfg = await this.probeSetting(input);
    if (!cfg.apiKey) throw new BadRequestException('请填写 API Key');
    try {
      return { models: await discoverModels(cfg) };
    } catch (err) {
      if (err instanceof ModelError) return { models: [], reason: err.reason, status: err.status };
      throw err;
    }
  }

  async testConnection(override: Partial<AiSetting> = {}) {
    return this.testResolved(await this.probeSetting(override));
  }

  async testResolved(cfg: AiSetting) {
    if (!cfg.apiKey || !cfg.model) {
      throw new BadRequestException('请先填写 API Key 和模型名称');
    }
    const started = Date.now();
    try {
      const { text: reply } = await requestText(cfg, [{ role: 'user', content: 'Reply with OK only.' }], true);
      return { ok: true, model: cfg.model, latencyMs: Date.now() - started, reply };
    } catch (err) {
      if (!(err instanceof ModelError)) throw err;
      return {
        ok: false,
        model: cfg.model,
        latencyMs: Date.now() - started,
        reason: err.reason,
        host: err.host,
        status: err.status,
        message: err.message,
      };
    }
  }

  async polish(params: {
    content: string;
    title?: string;
    action?: AiPolishAction;
    instruction?: string;
  }) {
    const action: AiPolishAction = ACTION_PROMPTS[params.action] ? params.action : 'polish';
    const purpose = ['summary','tags','title'].includes(action) ? 'metadata'
      : ['expand','custom'].includes(action) ? 'writing' : 'editing';
    const cfg = forUsage(await this.getSetting(false), purpose);
    if (!cfg.enabled) {
      throw new BadRequestException('AI 文章润色功能尚未开启，请先在「系统设置 -> AI 助手」中启用并配置');
    }
    if (!cfg.apiKey || !cfg.baseUrl || !cfg.model) {
      throw new BadRequestException('AI 配置不完整，请检查 API Base URL、API Key 和模型名称');
    }
    const content = String(params.content || '').trim();
    if (!content) {
      throw new BadRequestException('待润色内容不能为空');
    }

    const basePrompt = cfg.systemPrompt?.trim()
      ? `${cfg.systemPrompt.trim()}\n\n${ACTION_PROMPTS[action]}`
      : ACTION_PROMPTS[action];

    const userParts: string[] = [];
    if (params.title) {
      userParts.push(`文章标题：${params.title}`);
    }
    if (params.instruction?.trim()) {
      userParts.push(`额外要求：${params.instruction.trim()}`);
    }
    userParts.push(`正文内容：\n${content}`);

    const { text: resultText, usage } = await requestText(cfg, [
      { role: 'system', content: basePrompt },
      { role: 'user', content: userParts.join('\n\n') },
    ]).catch((err) => {
      if (err instanceof ModelError) throw new BadRequestException(err.message);
      throw err;
    });
    let suggestedTags: string[] | undefined;
    if (action === 'tags') {
      try {
        const match = resultText.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed)) {
            suggestedTags = parsed.map((t) => String(t).trim()).filter(Boolean);
          }
        }
      } catch {
        suggestedTags = resultText
          .split(/[,，\n]/)
          .map((s) => s.replace(/^[-*\d.\s"`']+/, '').trim())
          .filter(Boolean);
      }
    }

    return {
      action,
      model: cfg.model,
      original: content,
      result: resultText,
      suggestedTags,
      usage,
    };
  }
}
