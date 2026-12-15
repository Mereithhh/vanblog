import dns from 'node:dns';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { config } from 'src/config';
import {
  lookupModelHost,
  modelBase,
  modelEndpoint,
  modelFailure,
  modelOptions,
} from './ai-connection';
import { AiProvider, AiSetting } from './ai.provider';
import { AgentHarnessProvider } from './agent.harness';

const deepSeek: AiSetting = {
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-flash',
  apiKey: 'test-secret-placeholder',
  enabled: true,
  temperature: 0.4,
};

function provider(setting: AiSetting) {
  const store = {
    findOne: () => ({ exec: async () => ({ value: setting }) }),
    updateOne: async (_filter, update) => {
      setting = update.value;
    },
  };
  return new AiProvider(store as any);
}

describe('AI connection settings', () => {
  it.each([
    [' api.deepseek.com ', 'https://api.deepseek.com/chat/completions'],
    ['https://api.deepseek.com/v1/', 'https://api.deepseek.com/v1/chat/completions'],
    ['http://localhost:11434', 'http://localhost:11434/v1/chat/completions'],
    ['https://host.test/proxy/chat/completions/', 'https://host.test/proxy/chat/completions'],
    [
      'https://host.test/gateway/v4?api-version=2',
      'https://host.test/gateway/v4/chat/completions?api-version=2',
    ],
  ])('resolves %s', (input, expected) => {
    expect(modelEndpoint(input).href).toBe(expected);
    expect(modelEndpoint(input, true).href).toBe(expected);
  });

  it.each([
    'deeepseek',
    'https://api.deeepseek.com',
    'ftp://site.test',
    'https://user:password@site.test',
  ])('rejects %s', (input) => {
    expect(() => modelBase(input)).toThrow();
  });

  it('defaults new installations to Flash and preserves the origin of a legacy key-only record', async () => {
    expect((await provider({} as AiSetting).getSetting()).model).toBe('deepseek-flash');
    const legacy = await provider({ apiKey: 'old-key' } as AiSetting).getSetting();
    expect(legacy.baseUrl).toBe('https://api.openai.com/v1');
  });

  it('does not recover a saved credential across origins for tests or saves', async () => {
    const ai = provider(deepSeek);
    const masked = await ai.getSetting();
    expect(masked.apiKey).toContain('********');
    const changed = { ...masked, baseUrl: 'https://openrouter.ai/api/v1' };
    await expect(
      ai.testConnection({ ...masked, baseUrl: 'https://api.deepseek.com/tenant2' }),
    ).rejects.toThrow('API Key');
    await expect(ai.testConnection(changed)).rejects.toThrow('API Key');
    await expect(ai.updateSetting(changed)).rejects.toThrow('API Key');
    await expect(ai.testConnection({ baseUrl: changed.baseUrl })).rejects.toThrow('API Key');
    await expect(ai.testConnection({ ...changed, apiKey: '' })).rejects.toThrow('API Key');
    await ai.updateSetting({
      ...masked,
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-v4-pro',
    });
    expect((await ai.getSetting(false)).apiKey).toBe(deepSeek.apiKey);
    await ai.updateSetting({ ...changed, apiKey: 'new-provider-key' });
    expect((await ai.getSetting(false)).apiKey).toBe('new-provider-key');
  });

  it('uses a short non-thinking probe and respects model-specific parameters', () => {
    expect(modelOptions(deepSeek, 'test')).toEqual({
      thinking: { type: 'disabled' },
      max_tokens: 128,
    });
    expect(modelOptions(deepSeek, 'agent')).not.toHaveProperty('thinking');
    const gpt = { ...deepSeek, model: 'gpt-5.4-mini', baseUrl: 'https://api.openai.com/v1' };
    expect(modelOptions(gpt, 'test')).toEqual({ max_completion_tokens: 128 });
    expect(modelOptions(gpt, 'polish')).not.toHaveProperty('temperature');
    const claude = {
      ...deepSeek,
      model: 'claude-sonnet-5-5',
      baseUrl: 'https://api.anthropic.com/v1',
    };
    expect(modelOptions(claude, 'polish')).not.toHaveProperty('temperature');
    expect(modelEndpoint(claude.baseUrl, true).pathname).toBe('/v1/messages');
    expect(modelEndpoint(claude.baseUrl).pathname).toBe('/v1/chat/completions');
  });

  it.each([
    ['ENOTFOUND', 'dns'],
    ['EAI_AGAIN', 'dns'],
    ['ECONNABORTED', 'timeout'],
    ['ECONNREFUSED', 'offline'],
  ])('explains %s without leaking request details', (code, reason) => {
    const err = modelFailure(
      { code, message: 'secret' },
      new URL('https://host.test/private?key=secret'),
    );
    expect(err.reason).toBe(reason);
    expect(err.message).toContain('host.test');
    expect(err.message).not.toMatch(/private|secret/);
  });
});

describe('AI host resolution', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });
  it.each(['ENOTFOUND', 'EAI_AGAIN'])(
    'retries %s once via the same resolver with the absolute name',
    (code) => {
      const options = { all: true };
      const callback = jest.fn();
      const addresses = [{ address: '192.0.2.1', family: 4 }];
      const lookup = jest.spyOn(dns, 'lookup').mockImplementation(((host, opts, cb) => {
        if (host === 'api.deepseek.com') cb({ code });
        else cb(null, addresses);
      }) as any);
      lookupModelHost('api.deepseek.com', options, callback);
      expect(lookup).toHaveBeenCalledTimes(2);
      expect(lookup.mock.calls[1].slice(0, 2)).toEqual(['api.deepseek.com.', options]);
      expect(callback).toHaveBeenCalledWith(null, addresses);
    },
  );

  it.each(['ollama', '127.0.0.1', 'api.deepseek.com.'])('does not rewrite %s', (host) => {
    const lookup = jest
      .spyOn(dns, 'lookup')
      .mockImplementation(((_host, _opts, cb) => cb({ code: 'ENOTFOUND' })) as any);
    lookupModelHost(host, {}, jest.fn());
    expect(lookup).toHaveBeenCalledTimes(1);
  });
});

describe('AI requests against a local service', () => {
  const originalDemo = config.demo;
  const calls: any[] = [];
  let reply: (res: import('node:http').ServerResponse) => void;
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const part of req) raw += part;
    calls.push({ path: req.url, auth: req.headers.authorization, ...JSON.parse(raw || '{}') });
    reply(res);
  });
  let ai: AiProvider;
  beforeAll(async () => {
    (config as any).demo = 'false';
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const baseUrl = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/v1';
    ai = provider({ ...deepSeek, baseUrl });
  });
  afterAll(async () => {
    (config as any).demo = originalDemo;
    await new Promise<void>((done) => server.close(() => done()));
  });
  beforeEach(() => {
    calls.length = 0;
  });

  it('isolates saved keys, lists models and routes actual editing and agent requests', async () => {
    const baseUrl = (await ai.getSetting()).baseUrl;
    const extra = {
      id: 'writer',
      name: 'extra',
      baseUrl,
      model: 'writer-v2',
      apiKey: 'private-second-key',
    };
    const multi = provider({ ...deepSeek, baseUrl });
    const saved = await multi.updateSetting({
      profiles: [extra],
      routes: { writing: 'writer', agent: 'writer', metadata: 'writer' },
    });
    expect(JSON.stringify(saved)).not.toContain(extra.apiKey);
    expect(saved.profiles[0].apiKey).toBe('********');
    await multi.updateSetting(saved);
    await expect(
      multi.updateSetting({
        profiles: [{ ...saved.profiles[0], baseUrl: 'https://example.test' }],
      }),
    ).rejects.toThrow('API Key');
    await expect(multi.updateSetting({ profiles: [] })).rejects.toThrow('模型');
    reply = (res) => res.end(JSON.stringify({ data: [{ id: 'B' }, { id: 'A' }, { id: 'B' }, {}] }));
    expect(await multi.models({ ...saved.profiles[0], profileId: 'writer' })).toEqual({
      models: ['A', 'B'],
    });
    expect(calls.shift()).toMatchObject({ path: '/v1/models', auth: 'Bearer ' + extra.apiKey });
    reply = (res) => res.end(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }));
    for (const action of ['polish', 'expand', 'title'] as const)
      await multi.polish({ action, content: 'hello' });
    const harness = new AgentHarnessProvider(multi, { executeTool: jest.fn() } as any);
    expect((await harness.getMeta()).model).toBe(extra.model);
    await expect(
      harness.runChat(
        { sessionScope: 'previous', messages: [{ role: 'user', content: 'secret' }] },
        { id: 7 },
        () => {},
      ),
    ).rejects.toThrow('切换');
    await harness.runChat({ messages: [{ role: 'user', content: 'hi' }] }, { id: 7 }, () => {});
    expect(calls.map((c) => c.model)).toEqual([
      'deepseek-flash',
      'writer-v2',
      'writer-v2',
      'writer-v2',
    ]);
    expect(calls.map((c) => c.auth)).toEqual(
      [deepSeek.apiKey, extra.apiKey, extra.apiKey, extra.apiKey].map((k) => 'Bearer ' + k),
    );
    await multi.updateSetting({ profiles: [], routes: {} });
    expect((await harness.getMeta()).model).toBe('deepseek-flash');
  });

  it('keeps manual configuration available if model listing fails, without echoing private errors', async () => {
    reply = (res) => res.writeHead(401).end('private details');
    expect(await ai.models({})).toEqual({ models: [], reason: 'key', status: 401 });
    reply = (res) => res.end('<html>no model catalog</html>');
    expect(await ai.models({})).toEqual({ models: [] });
    await expect(ai.models({ profileId: 'missing', apiKey: '********' })).rejects.toThrow(
      'API Key',
    );
  });

  it('probes a dummy tool without running real blog operations', async () => {
    const executeTool = jest.fn();
    const harness = new AgentHarnessProvider(ai, { executeTool } as any);
    reply = (res) =>
      res.end(
        JSON.stringify({
          choices: [{ message: { tool_calls: [{ function: { name: 'vanblog_ping' } }] } }],
        }),
      );
    expect(await harness.probeTools(await ai.getSetting(false))).toBe(true);
    expect(calls[0].tools.map((t) => t.function.name)).toEqual(['vanblog_ping']);
    expect(executeTool).not.toHaveBeenCalled();
  });

  it('rejects approvals before execution if the connection has changed', async () => {
    const multi = provider({ ...deepSeek, baseUrl: (await ai.getSetting()).baseUrl });
    const executeTool = jest.fn();
    const harness = new AgentHarnessProvider(multi, { executeTool } as any);
    harness.setLlmInvokerForTest(async () => ({
      content: '',
      toolCalls: [
        {
          type: 'function',
          id: 'test',
          function: { name: 'delete_comment', arguments: '{"id":7}' },
        },
      ],
    }));
    let approvalId = '';
    await harness.runChat({ messages: [{ role: 'user', content: 'hi' }] }, { id: 7 }, (ev) => {
      if (ev.type === 'approval_required') approvalId = ev.approvalId;
    });
    await multi.updateSetting({ model: 'different' });
    await expect(harness.resolveApproval(approvalId, true, { id: 7 }, () => {})).rejects.toThrow(
      '更换',
    );
    expect(executeTool).not.toHaveBeenCalled();
  });

  it('tests the unsaved model and polishes with the saved one, preserving usage', async () => {
    reply = (res) =>
      res.end(
        JSON.stringify({ choices: [{ message: { content: 'OK' } }], usage: { total_tokens: 12 } }),
      );
    expect(await ai.testConnection({ model: 'deepseek-v4-pro' })).toMatchObject({
      ok: true,
      reply: 'OK',
    });
    expect(await ai.polish({ content: 'text' })).toMatchObject({
      result: 'OK',
      usage: { total_tokens: 12 },
    });
    expect(calls.map((c) => c.model)).toEqual(['deepseek-v4-pro', 'deepseek-flash']);
    expect(
      calls.every(
        (c) => c.path === '/v1/chat/completions' && c.auth === 'Bearer ' + deepSeek.apiKey,
      ),
    ).toBe(true);
  });

  it.each(['<html>ok</html>', '{"choices":[]}', '{"choices":[{"message":{"content":"  "}}]}'])(
    'rejects empty or unexpected success bodies',
    async (body) => {
      reply = (res) => res.end(body);
      expect(await ai.testConnection()).toMatchObject({ ok: false, reason: 'empty' });
      await expect(ai.polish({ content: 'text' })).rejects.toThrow('文字回复');
    },
  );

  it.each([
    [401, 'key'],
    [402, 'credit'],
    [404, 'model'],
    [429, 'limit'],
  ])('classifies %i without passing upstream text through', async (status, reason) => {
    reply = (res) => res.writeHead(Number(status)).end('private error');
    const result = await ai.testConnection();
    expect(result).toMatchObject({ ok: false, reason, status });
    expect(JSON.stringify(result)).not.toContain('private error');
    expect(calls).toHaveLength(1);
  });

  it('keeps reasoning in the DeepSeek tool continuation and out of client history', async () => {
    const events: any[] = [];
    const user = { id: 42 };
    const harness = new AgentHarnessProvider(ai, {
      executeTool: jest.fn().mockResolvedValue({ ok: true }),
    } as any);
    reply = (res) => {
      const delta =
        calls.length === 1
          ? {
              reasoning_content: 'internal-value',
              tool_calls: [
                { index: 0, id: 't1', function: { name: 'delete_comment', arguments: '{"id":7}' } },
              ],
            }
          : { content: 'Done' };
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.end('data: ' + JSON.stringify({ choices: [{ delta }] }) + '\n\ndata: [DONE]\n\n');
    };
    await harness.runChat({ messages: [{ role: 'user', content: 'moderate' }] }, user, (ev) =>
      events.push(ev),
    );
    const approval = events.find((e) => e.type === 'approval_required');
    expect(approval).toBeDefined();
    await harness.resolveApproval(approval.approvalId, true, user, (ev) => events.push(ev));
    expect(calls).toHaveLength(2);
    expect(calls[1].messages.find((m) => m.tool_calls).reasoning_content).toBe('internal-value');
    expect(JSON.stringify(events.find((e) => e.type === 'done').messages)).not.toContain(
      'internal-value',
    );
  });
});
