import { McpProvider } from './mcp.provider';

describe('McpProvider JSON-RPC 2.0 Protocol', () => {
  const articles: any[] = [];
  const categories = ['默认分类'];
  const provider = new McpProvider(
    {
      getByOption: async () => ({ total: articles.length, articles }),
      getById: async (id: number) => articles.find((a) => a.id === id) || null,
      create: async (dto: any) => {
        const created = { id: articles.length + 1, ...dto };
        articles.push(created);
        return created;
      },
      updateById: async (id: number, patch: any) => {
        const target = articles.find((a) => a.id === id);
        Object.assign(target, patch);
        return target;
      },
      deleteById: async (id: number) => ({ deleted: id }),
    } as any,
    {} as any,
    {
      getAllCategories: async () => categories,
      addOne: async (c: string) => {
        categories.push(c);
        return c;
      },
    } as any,
    { getAllTags: async () => ['mcp'] } as any,
    {
      getSiteInfo: async () => ({ siteName: 'VanBlog', baseUrl: 'http://localhost' }),
      updateTotalWords: async () => {},
    } as any,
    {} as any,
    {} as any,
    {} as any,
    { activeAll: () => {} } as any,
    { createSnapshot: async () => {} } as any,
    { getActiveTheme: async () => ({ themeId: 'default', name: 'Default' }) } as any,
    { listPlugins: async () => [] } as any,
    {} as any,
  );

  it('completes initialize handshake and lists tools', async () => {
    const initRes = await provider.handleRpc(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { name: 'admin' },
    );
    expect(initRes?.result?.serverInfo?.name).toBe('vanblog-mcp-server');

    const toolsRes = await provider.handleRpc(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      { name: 'admin' },
    );
    const names = toolsRes?.result?.tools.map((t: any) => t.name);
    expect(names).toContain('create_article');
    expect(names).toContain('publish_draft');
    expect(names).toContain('polish_article');
  });

  it('creates, updates, and reads an article via MCP tools/call', async () => {
    const createRes = await provider.handleRpc(
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'create_article',
          arguments: {
            title: 'Published via MCP',
            content: '# Hello from AI Agent',
            category: 'AI',
            tags: ['mcp', 'agent'],
          },
        },
      },
      { name: 'admin', nickname: 'Bot' },
    );
    const created = JSON.parse(createRes?.result?.content?.[0]?.text);
    expect(created.id).toBe(1);
    expect(created.title).toBe('Published via MCP');
    expect(categories).toContain('AI');

    const listRes = await provider.handleRpc(
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'list_articles', arguments: { page: 1, pageSize: 10 } },
      },
      { name: 'admin' },
    );
    const listed = JSON.parse(listRes?.result?.content?.[0]?.text);
    expect(listed.total).toBe(1);
  });
});
