import { McpToolDefinition } from '../mcp/mcp.provider';
import { ExternalMcpServerConfig } from './ai.provider';

const MCP_PROTOCOL_VERSION = '2025-03-26';

export interface ExternalMcpDiscoveryResult {
  ok: boolean;
  serverId: string;
  serverName: string;
  url: string;
  latencyMs: number;
  serverInfo?: { name?: string; version?: string };
  tools: McpToolDefinition[];
  error?: string;
}

const BLOCKED_HOSTS = new Set([
  '169.254.169.254',
  'metadata.google.internal',
  'metadata.goog',
  '100.100.100.200',
  'fd00:ec2::254',
]);

export function validateExternalMcpUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('MCP Server URL 格式无效');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('仅支持 http:// 或 https:// 协议的 Streamable HTTP MCP Server');
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (BLOCKED_HOSTS.has(host)) {
    throw new Error(`禁止访问云元数据地址: ${host}`);
  }
  return parsed;
}

export function sanitizeIdentifier(raw: string, fallback = 'mcp', maxLen = 24): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
  return cleaned || fallback;
}

export function buildNamespacedExternalToolName(serverId: string, rawToolName: string): string {
  const safeServer = sanitizeIdentifier(serverId, 'ext', 18);
  const safeTool = sanitizeIdentifier(rawToolName, 'tool', 36);
  return `mcp__${safeServer}__${safeTool}`.slice(0, 64);
}

async function parseJsonRpcResponse(res: Response): Promise<any> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/event-stream')) {
    const text = await res.text();
    const lines = text.split(/\r?\n/);
    let lastJson: any = null;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        lastJson = JSON.parse(payload);
      } catch {
        // ignore non-JSON keepalive
      }
    }
    if (!lastJson) {
      throw new Error('MCP SSE 响应中未找到有效 JSON-RPC 消息');
    }
    return lastJson;
  }
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`MCP 响应非合法 JSON: ${text.slice(0, 160)}`);
  }
}

async function postJsonRpc(
  url: string,
  headers: Record<string, string>,
  body: Record<string, any>,
  timeoutMs: number,
  sessionId?: string,
): Promise<{ data: any; sessionId?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const reqHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...headers,
    };
    if (sessionId) {
      reqHeaders['Mcp-Session-Id'] = sessionId;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const nextSessionId = res.headers.get('mcp-session-id') || sessionId;
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`MCP HTTP ${res.status}: ${errBody.slice(0, 200)}`);
    }
    if (res.status === 202) {
      return { data: null, sessionId: nextSessionId };
    }
    const data = await parseJsonRpcResponse(res);
    if (data?.error) {
      throw new Error(data.error?.message || `MCP JSON-RPC error ${data.error?.code}`);
    }
    return { data, sessionId: nextSessionId };
  } finally {
    clearTimeout(timer);
  }
}

async function initMcpSession(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
): Promise<{ sessionId?: string; serverInfo?: { name?: string; version?: string } }> {
  const initRes = await postJsonRpc(
    url,
    headers,
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'vanblog-studio-agent', version: '2.4.0' },
      },
    },
    timeoutMs,
  );
  // Best-effort initialized notification
  try {
    await postJsonRpc(
      url,
      headers,
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      Math.min(timeoutMs, 3000),
      initRes.sessionId,
    );
  } catch {
    // Some stateless servers ignore or don't implement notifications
  }
  return {
    sessionId: initRes.sessionId,
    serverInfo: initRes.data?.result?.serverInfo,
  };
}

export async function listExternalMcpTools(
  server: ExternalMcpServerConfig,
  timeoutMs = 8000,
): Promise<ExternalMcpDiscoveryResult> {
  const started = Date.now();
  try {
    const parsed = validateExternalMcpUrl(server.url);
    const headers = server.headers && typeof server.headers === 'object' ? server.headers : {};
    const { sessionId, serverInfo } = await initMcpSession(parsed.toString(), headers, timeoutMs);
    const listRes = await postJsonRpc(
      parsed.toString(),
      headers,
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      timeoutMs,
      sessionId,
    );
    const rawTools = Array.isArray(listRes.data?.result?.tools) ? listRes.data.result.tools : [];
    const tools: McpToolDefinition[] = rawTools
      .filter((t: any) => t && typeof t.name === 'string')
      .map((t: any) => ({
        name: String(t.name),
        description: String(t.description || ''),
        inputSchema:
          t.inputSchema && typeof t.inputSchema === 'object'
            ? t.inputSchema
            : { type: 'object', properties: {} },
      }));
    return {
      ok: true,
      serverId: server.id,
      serverName: server.name,
      url: server.url,
      latencyMs: Date.now() - started,
      serverInfo,
      tools,
    };
  } catch (err: any) {
    return {
      ok: false,
      serverId: server.id,
      serverName: server.name,
      url: server.url,
      latencyMs: Date.now() - started,
      tools: [],
      error: err?.name === 'AbortError' ? '连接超时' : String(err?.message || err),
    };
  }
}

export async function callExternalMcpTool(
  server: ExternalMcpServerConfig,
  rawToolName: string,
  args: Record<string, any>,
  timeoutMs = 20000,
): Promise<any> {
  const parsed = validateExternalMcpUrl(server.url);
  const headers = server.headers && typeof server.headers === 'object' ? server.headers : {};
  const { sessionId } = await initMcpSession(parsed.toString(), headers, Math.min(timeoutMs, 8000));
  const callRes = await postJsonRpc(
    parsed.toString(),
    headers,
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: rawToolName, arguments: args || {} },
    },
    timeoutMs,
    sessionId,
  );
  const result = callRes.data?.result;
  if (result?.isError) {
    const errMsg = Array.isArray(result.content)
      ? result.content.map((c: any) => c?.text || '').join('\n')
      : JSON.stringify(result);
    throw new Error(errMsg || 'External MCP tool returned error');
  }
  if (Array.isArray(result?.content)) {
    const texts = result.content
      .map((c: any) => (typeof c?.text === 'string' ? c.text : JSON.stringify(c)))
      .filter(Boolean);
    if (texts.length === 1) {
      try {
        return JSON.parse(texts[0]);
      } catch {
        return texts[0];
      }
    }
    return texts.join('\n');
  }
  return result ?? { ok: true };
}
