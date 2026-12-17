import { api } from './api';

export interface AdminWebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  annotations?: { readOnlyHint?: boolean };
  execute: (args: Record<string, any>) => Promise<{ content: Array<{ type: 'text'; text: string }> }>;
}

interface ModelContextLike {
  registerTool?: (tool: AdminWebMcpTool) => Promise<void> | void;
  unregisterTool?: (name: string) => Promise<void> | void;
}

export function getBrowserModelContext(): ModelContextLike | null {
  if (typeof window === 'undefined') return null;
  const docMc = (document as any)?.modelContext;
  if (docMc && typeof docMc.registerTool === 'function') return docMc;
  const navMc = (navigator as any)?.modelContext;
  if (navMc && typeof navMc.registerTool === 'function') return navMc;
  return null;
}

function textResult(data: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: typeof data === 'string' ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
}

export function buildAdminWebMcpTools(): AdminWebMcpTool[] {
  return [
    {
      name: 'create_or_update_draft',
      description: 'Create a new draft or update an existing draft in VanBlog Admin using the current logged-in session.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'Optional existing draft ID to update.' },
          title: { type: 'string', description: 'Draft title.' },
          content: { type: 'string', description: 'Markdown content.' },
          category: { type: 'string', description: 'Category name.' },
          tags: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'content'],
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        if (args.id) {
          const res = await api.updateDraft(args.id, {
            title: args.title,
            content: args.content,
            category: args.category,
            tags: args.tags,
          });
          return textResult(res);
        }
        const res = await api.createDraft({
          title: args.title,
          content: args.content,
          category: args.category || '默认分类',
          tags: args.tags || [],
        });
        return textResult(res);
      },
    },
    {
      name: 'publish_article',
      description: 'Create and immediately publish a Markdown article to VanBlog.',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          content: { type: 'string' },
          category: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          pathname: { type: 'string' },
        },
        required: ['title', 'content'],
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        const res = await api.createArticle({
          title: args.title,
          content: args.content,
          category: args.category || '默认分类',
          tags: args.tags || [],
          pathname: args.pathname || undefined,
        });
        return textResult(res);
      },
    },
    {
      name: 'moderate_pending_comments',
      description: 'List pending comments or approve/spam a comment by ID.',
      inputSchema: {
        type: 'object',
        properties: {
          commentId: { type: 'number' },
          status: { type: 'string', enum: ['approved', 'waiting', 'spam'] },
        },
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        if (args.commentId && args.status) {
          const res = await api.updateComment(args.commentId, { status: args.status });
          return textResult(res);
        }
        const res = await api.getComments({ status: 'waiting', page: 1, pageSize: 20 });
        return textResult(res);
      },
    },
    {
      name: 'switch_theme',
      description: 'Activate a VanBlog theme by themeId (e.g. default, vanblog-v2, swiss-brutalist, atelier-bento).',
      inputSchema: {
        type: 'object',
        properties: {
          themeId: { type: 'string' },
        },
        required: ['themeId'],
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        const res = await api.activateTheme(String(args.themeId));
        return textResult(res);
      },
    },
    {
      name: 'toggle_plugin',
      description: 'Enable or disable an installed VanBlog plugin by pluginId.',
      inputSchema: {
        type: 'object',
        properties: {
          pluginId: { type: 'string' },
          enabled: { type: 'boolean' },
        },
        required: ['pluginId', 'enabled'],
      },
      annotations: { readOnlyHint: false },
      execute: async (args) => {
        const res = await api.updatePlugin(String(args.pluginId), { enabled: Boolean(args.enabled) });
        return textResult({
          statusCode: res.statusCode,
          message: res.message,
          data: res.data && { pluginId: res.data.pluginId, enabled: res.data.enabled },
        });
      },
    },
    {
      name: 'trigger_backup',
      description: 'Trigger a full VanBlog data backup snapshot and return its download availability.',
      inputSchema: {
        type: 'object',
        properties: {},
      },
      annotations: { readOnlyHint: true },
      execute: async () => {
        const blob = await api.exportBackup();
        return textResult({ ok: true, bytes: blob.size, contentType: blob.type });
      },
    },
  ];
}

export function mountAdminWebMcp(): () => void {
  if (typeof window === 'undefined') return () => {};
  const tools = buildAdminWebMcpTools();
  const mc = getBrowserModelContext();
  const registered: string[] = [];

  (window as any).__VANBLOG_ADMIN_WEBMCP__ = {
    scope: 'admin',
    supported: Boolean(mc),
    tools: tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      annotations: t.annotations,
    })),
    invoke: async (name: string, args: Record<string, any> = {}) => {
      const tool = tools.find((t) => t.name === name);
      if (!tool) throw new Error(`Unknown Admin WebMCP tool: ${name}`);
      return tool.execute(args);
    },
  };

  if (mc && typeof mc.registerTool === 'function') {
    for (const tool of tools) {
      Promise.resolve(mc.registerTool(tool))
        .then(() => {
          registered.push(tool.name);
        })
        .catch(() => {});
    }
  }

  return () => {
    if (mc && typeof mc.unregisterTool === 'function') {
      for (const name of registered) {
        Promise.resolve(mc.unregisterTool(name)).catch(() => {});
      }
    }
  };
}
