import { BadRequestException } from '@nestjs/common';
import axios, { type AxiosRequestConfig } from 'axios';
import * as dns from 'node:dns';
import { isIP, LookupFunction } from 'node:net';
import { Readable } from 'node:stream';
import type { AiSetting } from './ai.provider';

// Retry name resolution, never the HTTP request. Some container search domains
// return NOERROR with no records and prevent lookup of the actual public name.
// The URL, TLS server name, Host header and the system resolver all stay intact.
export const lookupModelHost: LookupFunction = (host, options, callback) => {
  dns.lookup(host, options, (err, addresses, family) => {
    if (
      (err?.code === 'ENOTFOUND' || err?.code === 'EAI_AGAIN') &&
      host.includes('.') &&
      !host.endsWith('.') &&
      !isIP(host)
    ) {
      return dns.lookup(host + '.', options, callback);
    }
    callback(err, addresses, family);
  });
};

export function modelBase(input: string): URL {
  const raw = String(input || '').trim();
  let url: URL;
  try {
    url = new URL(/^api\.deepseek\.com(?:\/|$)/i.test(raw) ? 'https://' + raw : raw);
  } catch {
    throw new BadRequestException('请填写完整的接口地址，例如 https://api.deepseek.com');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash) {
    throw new BadRequestException('接口地址只支持 HTTP 或 HTTPS，请把密钥单独填在 API Key 一栏');
  }
  if (/^(api\.)?dee+pse+k\.com$/i.test(url.hostname) && url.hostname !== 'api.deepseek.com') {
    throw new BadRequestException('请检查 DeepSeek 地址，官方接口是 https://api.deepseek.com');
  }
  return url;
}

export function modelEndpoint(base: string, nativeClaude = false) {
  const url = modelBase(base);
  let path = url.pathname.replace(/\/+$/, '');
  if (!path && url.hostname !== 'api.deepseek.com') path = '/v1';
  if (nativeClaude && url.hostname === 'api.anthropic.com') {
    path = path.replace(/\/(chat\/completions|messages)$/, '') + '/messages';
  } else if (!path.endsWith('/chat/completions')) {
    if (url.hostname === 'api.anthropic.com') path = path.replace(/\/messages$/, '');
    path += '/chat/completions';
  }
  url.pathname = path;
  return url;
}

export function modelOptions(cfg: AiSetting, mode: 'test' | 'polish' | 'agent') {
  const options: Record<string, unknown> = {};
  const openAiReasoning = /^(?:gpt-[56](?:[.-]|$)|o[134](?:-|$))/i.test(cfg.model);
  const test = mode === 'test';
  const host = modelBase(cfg.baseUrl).hostname;
  const deepSeek = host === 'api.deepseek.com' && /^deepseek-(?:flash|v4-)/.test(cfg.model);
  if (test) {
    // A free router or local thinking model can spend the first tokens before replying.
    const budget = /^(openrouter\/free|qwen3\.5:4b)$/.test(cfg.model) ? 512 : 128;
    options[openAiReasoning ? 'max_completion_tokens' : 'max_tokens'] = budget;
  }
  if (test && (deepSeek || (host === 'open.bigmodel.cn' && cfg.model === 'glm-4.7-flash'))) {
    options.thinking = { type: 'disabled' };
  }
  if (!test && !openAiReasoning && !deepSeek && !/deepseek-reasoner|^claude-/i.test(cfg.model)) {
    options.temperature = cfg.temperature ?? 0.4;
  }
  return options;
}

type Failure =
  'dns' | 'timeout' | 'key' | 'credit' | 'limit' | 'model' | 'offline' | 'empty' | 'other';

export class ModelError extends Error {
  constructor(
    public reason: Failure,
    public host: string,
    public status?: number,
  ) {
    const labels: Record<Failure, string> = {
      dns: '博客服务器找不到这个域名。请检查接口地址和服务器或容器的 DNS 设置。',
      timeout: '模型响应超时。请稍后再试，或换用响应更快的模型。',
      key: '密钥无效或没有访问权限。请核对服务商、API Key 和模型权限。',
      credit: '账户余额或可用额度不足。请查看服务商的用量页面。',
      limit: '请求过于频繁或额度已用完。请稍后再试或查看服务商限额。',
      model: '请核对接口地址、模型名称和该模型支持的参数。',
      offline: '连接被拒绝。请检查模型服务是否启动，端口能否从博客服务器访问。',
      empty: '未收到模型的文字回复。请核对接口地址和模型是否支持对话。',
      other: '模型请求失败。请检查接口地址、模型名称和服务商状态。',
    };
    super([host, status ? 'HTTP ' + status : '', labels[reason]].filter(Boolean).join(' · '));
  }
}

// Never expose upstream bodies, headers, paths or query strings in admin errors.
export function modelFailure(error: any, url: URL): ModelError {
  if (error instanceof ModelError) return error;
  const status = error?.response?.status;
  const code = error?.code ?? error?.cause?.code;
  let reason: Failure = 'other';
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') reason = 'dns';
  else if (code === 'ETIMEDOUT' || code === 'ECONNABORTED' || status === 504) reason = 'timeout';
  else if (code === 'ECONNREFUSED') reason = 'offline';
  else if (status === 401 || status === 403) reason = 'key';
  else if (status === 402) reason = 'credit';
  else if (status === 429) reason = 'limit';
  else if (status === 404 || status === 400 || status === 422) reason = 'model';
  return new ModelError(reason, url.hostname, status);
}

// Node types address families as number. Axios narrows the same callback to 4 | 6.
const modelHttp = axios.create({
  lookup: lookupModelHost as AxiosRequestConfig['lookup'],
  maxRedirects: 0,
});

export async function requestText(
  cfg: AiSetting,
  messages: { role: string; content: string }[],
  test = false,
) {
  const url = modelEndpoint(cfg.baseUrl);
  try {
    const { data } = await modelHttp.post(
      url.href,
      {
        model: cfg.model,
        messages,
        ...modelOptions(cfg, test ? 'test' : 'polish'),
      },
      {
        headers: { Authorization: 'Bearer ' + cfg.apiKey },
        timeout: test ? 30000 : 90000,
      },
    );
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) throw new ModelError('empty', url.hostname);
    return { text: text.trim(), usage: data.usage ?? null };
  } catch (err) {
    throw modelFailure(err, url);
  }
}

export async function requestStream(
  url: URL,
  headers: Record<string, string>,
  body: object,
  signal?: AbortSignal,
) {
  try {
    const res = await modelHttp.post<Readable>(url.href, body, {
      headers,
      signal,
      responseType: 'stream',
      timeout: 120000,
    });
    return new Response(Readable.toWeb(res.data) as ReadableStream, {
      headers: { 'content-type': String(res.headers['content-type'] || '') },
    });
  } catch (err) {
    if (axios.isAxiosError(err)) err.response?.data?.destroy?.();
    if (signal?.aborted) throw err;
    throw modelFailure(err, url);
  }
}

export async function discoverModels(cfg: AiSetting) {
  const url = modelEndpoint(cfg.baseUrl);
  url.pathname = url.pathname.replace(/\/chat\/completions$/, '/models');
  const headers =
    url.hostname === 'api.anthropic.com'
      ? { 'x-api-key': cfg.apiKey, 'anthropic-version': '2023-06-01' }
      : { Authorization: 'Bearer ' + cfg.apiKey };
  try {
    const { data } = await modelHttp.get(url.href, {
      headers,
      timeout: 12000,
      maxContentLength: 8 * 1024 * 1024,
    });
    if (!Array.isArray(data?.data)) return [];
    const models = new Set<string>();
    for (const item of data.data) {
      if (typeof item?.id === 'string' && item.id.trim()) models.add(item.id.trim());
    }
    return [...models].sort();
  } catch (err) {
    throw modelFailure(err, url);
  }
}
