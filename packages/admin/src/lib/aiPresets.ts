// Keep provider IDs out of translations. A preset only changes the unsaved form.
export const aiPresets = [
  {
    id: 'flash',
    group: 'paid',
    name: 'DeepSeek Flash',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    link: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'pro',
    group: 'paid',
    name: 'DeepSeek V4 Pro',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-v4-pro',
    link: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'openai',
    group: 'paid',
    name: 'GPT-5.4 mini',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-5.4-mini',
    link: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'anthropic',
    group: 'paid',
    name: 'Claude Sonnet 5.5',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-sonnet-5-5',
    link: 'https://platform.claude.com/keys/api-keys',
  },
  {
    id: 'aiapi-network',
    group: 'paid',
    name: 'AI API',
    baseUrl: 'https://api.aiapi.network/v1',
    model: 'gpt-6.1-terra',
    link: 'https://aiapi.network/keys',
  },
  {
    id: 'glm',
    group: 'freeOrLocal',
    name: 'GLM-4.7-Flash',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4.7-flash',
    link: 'https://bigmodel.cn/usercenter/proj-mgmt/apikey',
  },
  {
    id: 'free',
    group: 'freeOrLocal',
    name: 'OpenRouter Free',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openrouter/free',
    link: 'https://openrouter.ai/settings/keys',
  },
  {
    id: 'local',
    group: 'freeOrLocal',
    name: 'Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen3.5:4b',
    link: 'https://ollama.com/library/qwen3.5:4b',
  },
] as const;

export type AiPreset = (typeof aiPresets)[number];

export function parseBase(raw: string) {
  const base = String(raw || '').trim();
  try {
    const url = new URL(/^api\.deepseek\.com(?:\/|$)/i.test(base) ? 'https://' + base : base);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password && !url.hash) return url;
  } catch {
    // An incomplete URL is expected while typing.
  }
}

export function aiService(cfg: { baseUrl?: string; model?: string }) {
  const base = parseBase(cfg.baseUrl);
  const candidates = aiPresets.filter((p) => new URL(p.baseUrl).origin === base?.origin);
  const preset =
    candidates.find((p) => p.model === cfg.model?.trim()) ||
    (base?.port === '11434'
      ? aiPresets.find((p) => p.id === 'local' && p.model === cfg.model?.trim())
      : undefined);
  return { base, preset, service: preset || candidates[0] };
}

function credentialScope(url: URL) {
  let path = url.pathname.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  if (url.origin === 'https://api.deepseek.com' && path === '/v1') path = '';
  return url.origin + path + url.search;
}

export function changeBase<T extends { baseUrl?: string; apiKey?: string }>(
  cfg: T,
  baseUrl: string,
) {
  const prev = parseBase(cfg.baseUrl);
  const next = parseBase(baseUrl);
  const keep = prev && next && credentialScope(prev) === credentialScope(next);
  return { ...cfg, baseUrl, apiKey: keep ? cfg.apiKey : '' };
}

export function choosePreset<T extends { baseUrl?: string; apiKey?: string }>(
  cfg: T,
  preset: AiPreset,
) {
  const next = changeBase(cfg, preset.baseUrl);
  return {
    ...next,
    enabled: true,
    model: preset.model,
    apiKey: next.apiKey || (preset.id === 'local' ? 'ollama' : ''),
  };
}
