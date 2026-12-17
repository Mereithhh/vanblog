import { McpProvider } from './mcp.provider';
import { config } from 'src/config';

describe('McpProvider JSON-RPC 2.0 Protocol', () => {
  const articles: any[] = [];
  const categories = ['默认分类'];
  const articlePublished = jest.fn();
  const runHook = jest.fn().mockResolvedValue([]);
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
    {
      findById: async () => ({ title: 'From draft', category: 'AI', content: 'Draft' }),
      deleteById: jest.fn(),
    } as any,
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
    { listPlugins: async () => [], articlePublished, runHook } as any,
    {} as any,
  );

  it('blocks demo writes and live model requests without blocking reads', async () => {
    const original = config.demo;
    try {
      config.demo = true;
      await expect(provider.executeTool('update_article', { id: 1 }, {})).rejects.toThrow(/演示站/);
      await expect(provider.executeTool('polish_article', {}, {})).rejects.toThrow(/演示站/);
      await expect(provider.executeTool('list_articles', {}, {})).resolves.toHaveProperty('total');
    } finally {
      config.demo = original;
    }
  });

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
    expect(articlePublished).toHaveBeenCalledWith(created);
    expect(categories).toContain('AI');
    await provider.executeTool(
      'update_article',
      { id: created.id, title: 'Edited' },
      { name: 'admin' },
    );
    expect(runHook).toHaveBeenCalledTimes(1);
    expect(runHook).toHaveBeenCalledWith('afterUpdateArticle', {
      article: expect.objectContaining({
        id: created.id,
        title: 'Edited',
        content: created.content,
      }),
    });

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

  it('notifies plugins after publishing a draft via MCP', async () => {
    articlePublished.mockClear();
    const result = await provider.executeTool('publish_draft', { id: 12 }, { name: 'admin' });
    expect(articlePublished).toHaveBeenCalledTimes(1);
    expect(articlePublished).toHaveBeenCalledWith(result);
  });

  it('supports site config, menus, themes, plugins, and deep analytics tools', async () => {
    let siteInfo: any = { siteName: 'Old Blog', siteDesc: 'Old Desc', baseUrl: 'http://localhost' };
    let menuSetting: any = { data: [{ id: 1, name: '首页', value: '/', level: 0 }] };
    let activeThemeId = 'default';
    let pluginEnabled = true;

    const richProvider = new McpProvider(
      {
        getAll: async () => [
          { id: 1, title: 'Tagged Post', category: 'DevOps', tags: ['Docker'], hidden: false },
          { id: 2, title: 'Untagged Post', category: 'DevOps', tags: [], hidden: false },
          { id: 3, title: 'Case Tag Post', category: 'DevOps', tags: ['docker'], hidden: false },
        ],
      } as any,
      {} as any,
      { getAllCategories: async () => ['DevOps'] } as any,
      { getAllTags: async () => ['Docker', 'docker'] } as any,
      {
        getSiteInfo: async () => siteInfo,
        updateSiteInfo: async (patch: any) => {
          siteInfo = { ...siteInfo, ...patch };
        },
        getLinks: async () => [],
        addOrUpdateLink: async () => {},
      } as any,
      {
        listAdminComments: async ({ status }: any) => ({
          total: status === 'waiting' ? 2 : status === 'approved' ? 10 : 1,
        }),
      } as any,
      {} as any,
      {
        getWelcomePageData: async (tab: string) => ({ tab, ok: true }),
      } as any,
      { activeAll: jest.fn() } as any,
      {} as any,
      {
        listThemes: async () => [{ themeId: 'default', name: 'Default', active: activeThemeId === 'default' }],
        getActiveTheme: async () => ({ themeId: activeThemeId, name: activeThemeId }),
        activateTheme: async (id: string) => {
          activeThemeId = id;
          return { themeId: id, name: id, active: true };
        },
      } as any,
      {
        listPlugins: async () => [{ pluginId: 'vanblog-seo-jsonld', name: 'SEO', enabled: pluginEnabled }],
        updatePlugin: async (id: string, patch: any) => {
          if (typeof patch.enabled === 'boolean') pluginEnabled = patch.enabled;
          return { pluginId: id, name: 'SEO', enabled: pluginEnabled, config: patch.config || {} };
        },
      } as any,
      {} as any,
      {
        getMenuSetting: async () => menuSetting,
        updateMenuSetting: async (dto: any) => {
          menuSetting = dto;
        },
        getWalineSetting: async () => ({
          forbiddenWords: ['spam'],
          'smtp.pass': 'super-secret-pass',
          webhook: 'https://example.test/token',
        }),
      } as any,
      {
        getAll: async () => [],
      } as any,
    );

    const updatedSite = await richProvider.executeTool(
      'update_site_info',
      { siteName: 'AI-Native Blog', siteDesc: 'Built for AI Era' },
      { name: 'admin' },
    );
    expect(updatedSite.siteName).toBe('AI-Native Blog');

    const analytics = await richProvider.executeTool('get_analytics', { scope: 'all' }, { name: 'admin' });
    expect(analytics.overview.tab).toBe('overview');
    expect(analytics.viewer.tab).toBe('viewer');
    expect(analytics.article.tab).toBe('article');
    expect(analytics.health.untaggedPublicCount).toBe(1);
    expect(analytics.health.caseDuplicateTags).toEqual([['Docker', 'docker']]);
    expect(analytics.health.commentsSummary).toEqual({ approved: 10, waiting: 2, spam: 1 });

    const commentCfg = await richProvider.executeTool('get_comment_settings', {}, { name: 'admin' });
    expect(commentCfg['smtp.pass']).toBe('********');
    expect(commentCfg.webhook).toBe('********');

    await richProvider.executeTool('activate_theme', { themeId: 'vanblog-v2' }, { name: 'admin' });
    expect(activeThemeId).toBe('vanblog-v2');

    await richProvider.executeTool('update_plugin', { pluginId: 'vanblog-seo-jsonld', enabled: false }, { name: 'admin' });
    expect(pluginEnabled).toBe(false);
  });
});
