import { Injectable, Logger } from '@nestjs/common';
import { ArticleProvider } from '../article/article.provider';
import { DraftProvider } from '../draft/draft.provider';
import { CategoryProvider } from '../category/category.provider';
import { TagProvider } from '../tag/tag.provider';
import { MetaProvider } from '../meta/meta.provider';
import { CommentProvider } from '../comment/comment.provider';
import { StaticProvider } from '../static/static.provider';
import { AnalysisProvider } from '../analysis/analysis.provider';
import { ISRProvider } from '../isr/isr.provider';
import { RevisionProvider } from '../revision/revision.provider';
import { ThemeProvider } from '../theme/theme.provider';
import { PluginProvider } from '../plugin/plugin.provider';
import { AiProvider } from '../ai/ai.provider';
import { version } from 'src/utils/loadConfig';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, any>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: any;
  error?: { code: number; message: string; data?: any };
}

const MCP_PROTOCOL_VERSION = '2025-03-26';

export const MCP_TOOLS = [
  {
    name: 'list_articles',
    description: '列出或搜索 VanBlog 文章列表（支持分页、分类、标签、关键词过滤）。',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'number', description: '页码，从 1 开始，默认 1' },
        pageSize: { type: 'number', description: '每页数量，默认 10' },
        category: { type: 'string', description: '按分类过滤' },
        tags: { type: 'string', description: '按标签过滤' },
        title: { type: 'string', description: '按标题关键词模糊搜索' },
      },
    },
  },
  {
    name: 'get_article',
    description: '获取单篇文章的完整内容和元信息（支持按数字 ID 或自定义 pathname 查询）。',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number', description: '文章 ID' },
        pathname: { type: 'string', description: '文章自定义路径名' },
      },
    },
  },
  {
    name: 'create_article',
    description: '创建并发布一篇新文章到 VanBlog（自动触发增量静态渲染 ISR）。',
    inputSchema: {
      type: 'object',
      required: ['title', 'content', 'category'],
      properties: {
        title: { type: 'string', description: '文章标题' },
        content: { type: 'string', description: 'Markdown 正文内容' },
        category: { type: 'string', description: '分类名称（不存在时会自动创建）' },
        tags: { type: 'array', items: { type: 'string' }, description: '标签列表' },
        top: { type: 'number', description: '置顶优先级，0 表示不置顶' },
        hidden: { type: 'boolean', description: '是否隐藏文章' },
        private: { type: 'boolean', description: '是否加密文章' },
        password: { type: 'string', description: '加密密码（private 为 true 时必填）' },
        pathname: { type: 'string', description: '自定义路径名' },
        cover: { type: 'string', description: '封面图 URL' },
        copyright: { type: 'string', description: '自定义版权声明' },
        author: { type: 'string', description: '作者名' },
      },
    },
  },
  {
    name: 'update_article',
    description: '更新已有文章的标题、正文、分类、标签或属性（自动保存更新前历史版本并触发 ISR）。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'number', description: '文章 ID' },
        title: { type: 'string' },
        content: { type: 'string' },
        category: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        top: { type: 'number' },
        hidden: { type: 'boolean' },
        private: { type: 'boolean' },
        password: { type: 'string' },
        pathname: { type: 'string' },
        cover: { type: 'string' },
      },
    },
  },
  {
    name: 'delete_article',
    description: '删除指定 ID 的文章（软删除）并刷新前台缓存。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'number', description: '文章 ID' },
      },
    },
  },
  {
    name: 'list_drafts',
    description: '列出 VanBlog 草稿列表。',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'number' },
        pageSize: { type: 'number' },
        category: { type: 'string' },
        title: { type: 'string' },
      },
    },
  },
  {
    name: 'create_draft',
    description: '创建一篇新草稿（不会立即在前台公开展示）。',
    inputSchema: {
      type: 'object',
      required: ['title', 'content', 'category'],
      properties: {
        title: { type: 'string' },
        content: { type: 'string' },
        category: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        author: { type: 'string' },
      },
    },
  },
  {
    name: 'update_draft',
    description: '更新草稿内容或元信息。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'number' },
        title: { type: 'string' },
        content: { type: 'string' },
        category: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'publish_draft',
    description: '将指定 ID 的草稿发布为正式文章，并删除原草稿。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'number', description: '草稿 ID' },
        top: { type: 'number' },
        hidden: { type: 'boolean' },
        private: { type: 'boolean' },
        password: { type: 'string' },
        pathname: { type: 'string' },
        cover: { type: 'string' },
      },
    },
  },
  {
    name: 'list_categories',
    description: '获取站点所有分类列表。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'create_category',
    description: '新建一个文章分类。',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: { name: { type: 'string', description: '分类名称' } },
    },
  },
  {
    name: 'list_tags',
    description: '获取站点所有文章标签。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_comments',
    description: '查询站点评论列表（可按状态 approved/waiting/spam 或关键词筛选）。',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'number' },
        pageSize: { type: 'number' },
        status: { type: 'string', enum: ['approved', 'waiting', 'spam'] },
        keyword: { type: 'string' },
        url: { type: 'string' },
      },
    },
  },
  {
    name: 'reply_comment',
    description: '以博主身份回复指定 ID 的访客评论。',
    inputSchema: {
      type: 'object',
      required: ['id', 'comment'],
      properties: {
        id: { type: 'number', description: '目标评论 ID' },
        comment: { type: 'string', description: '回复内容（支持 Markdown）' },
      },
    },
  },
  {
    name: 'moderate_comment',
    description: '审核或管理评论（修改状态 approved/waiting/spam 或置顶/取消置顶）。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'number' },
        status: { type: 'string', enum: ['approved', 'waiting', 'spam'] },
        sticky: { type: 'boolean' },
      },
    },
  },
  {
    name: 'delete_comment',
    description: '删除指定 ID 的评论及其子回复。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'number' } },
    },
  },
  {
    name: 'list_images',
    description: '列出图床中已上传的图片资源。',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'number' },
        pageSize: { type: 'number' },
      },
    },
  },
  {
    name: 'get_site_info',
    description: '获取站点基本信息（站点名、描述、URL、作者等）和活跃主题/插件概览。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_analytics',
    description: '获取站点近期访客统计与文章阅读概览。',
    inputSchema: {
      type: 'object',
      properties: {
        overviewPageSize: { type: 'number', description: '排行文章数量，默认 10' },
      },
    },
  },
  {
    name: 'list_revisions',
    description: '查看某篇文章或草稿的历史版本快照。',
    inputSchema: {
      type: 'object',
      required: ['targetId'],
      properties: {
        targetType: { type: 'string', enum: ['article', 'draft'], default: 'article' },
        targetId: { type: 'number' },
      },
    },
  },
  {
    name: 'restore_revision',
    description: '恢复指定 ID 的文章/草稿历史版本。',
    inputSchema: {
      type: 'object',
      required: ['revisionId'],
      properties: { revisionId: { type: 'number' } },
    },
  },
  {
    name: 'polish_article',
    description: '调用已配置的 AI 助手润色/校对/摘要/翻译 Markdown 文章内容。',
    inputSchema: {
      type: 'object',
      required: ['content'],
      properties: {
        content: { type: 'string' },
        title: { type: 'string' },
        action: {
          type: 'string',
          enum: ['polish', 'grammar', 'expand', 'concise', 'summary', 'tags', 'title', 'translate', 'custom'],
        },
        instruction: { type: 'string' },
      },
    },
  },
  {
    name: 'trigger_isr',
    description: '手动触发全站增量静态渲染 (ISR) 以立即更新前台页面。',
    inputSchema: { type: 'object', properties: {} },
  },
];

@Injectable()
export class McpProvider {
  private readonly logger = new Logger(McpProvider.name);

  constructor(
    private readonly articleProvider: ArticleProvider,
    private readonly draftProvider: DraftProvider,
    private readonly categoryProvider: CategoryProvider,
    private readonly tagProvider: TagProvider,
    private readonly metaProvider: MetaProvider,
    private readonly commentProvider: CommentProvider,
    private readonly staticProvider: StaticProvider,
    private readonly analysisProvider: AnalysisProvider,
    private readonly isrProvider: ISRProvider,
    private readonly revisionProvider: RevisionProvider,
    private readonly themeProvider: ThemeProvider,
    private readonly pluginProvider: PluginProvider,
    private readonly aiProvider: AiProvider,
  ) {}

  async handleRpc(req: JsonRpcRequest, user: any): Promise<JsonRpcResponse | null> {
    const id = req.id ?? null;
    const method = req.method;
    const params = req.params || {};

    try {
      switch (method) {
        case 'initialize':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: MCP_PROTOCOL_VERSION,
              capabilities: {
                tools: { listChanged: false },
                resources: { subscribe: false, listChanged: false },
                prompts: { listChanged: false },
              },
              serverInfo: {
                name: 'vanblog-mcp-server',
                version: version || '1.0.0',
              },
            },
          };

        case 'notifications/initialized':
          return null;

        case 'ping':
          return { jsonrpc: '2.0', id, result: {} };

        case 'tools/list':
          return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };

        case 'tools/call': {
          const toolName = String(params.name || '');
          const args = params.arguments || {};
          const output = await this.executeTool(toolName, args, user);
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [
                {
                  type: 'text',
                  text: typeof output === 'string' ? output : JSON.stringify(output, null, 2),
                },
              ],
            },
          };
        }

        case 'resources/list':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              resources: [
                {
                  uri: 'vanblog://site-info',
                  name: 'VanBlog Site Info',
                  mimeType: 'application/json',
                  description: 'Current blog site configuration and metadata',
                },
                {
                  uri: 'vanblog://categories',
                  name: 'VanBlog Categories',
                  mimeType: 'application/json',
                  description: 'All blog categories',
                },
                {
                  uri: 'vanblog://articles',
                  name: 'VanBlog Recent Articles',
                  mimeType: 'application/json',
                  description: 'Recent published articles list',
                },
              ],
            },
          };

        case 'resources/read': {
          const uri = String(params.uri || '');
          let payload: any;
          if (uri === 'vanblog://site-info') {
            payload = await this.metaProvider.getSiteInfo();
          } else if (uri === 'vanblog://categories') {
            payload = await this.categoryProvider.getAllCategories(true);
          } else if (uri === 'vanblog://articles') {
            payload = await this.articleProvider.getByOption({ page: 1, pageSize: 20 } as any, false);
          } else {
            return {
              jsonrpc: '2.0',
              id,
              error: { code: -32602, message: `Unknown resource URI: ${uri}` },
            };
          }
          return {
            jsonrpc: '2.0',
            id,
            result: {
              contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(payload, null, 2) }],
            },
          };
        }

        case 'prompts/list':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              prompts: [
                {
                  name: 'write_post',
                  description: '根据主题撰写结构清晰的技术博客并直接发布到 VanBlog',
                  arguments: [{ name: 'topic', description: '文章主题', required: true }],
                },
                {
                  name: 'polish_post',
                  description: '读取指定文章 ID 并润色排版后更新',
                  arguments: [{ name: 'articleId', description: '文章 ID', required: true }],
                },
              ],
            },
          };

        case 'prompts/get': {
          const name = String(params.name || '');
          const args = params.arguments || {};
          if (name === 'write_post') {
            return {
              jsonrpc: '2.0',
              id,
              result: {
                messages: [
                  {
                    role: 'user',
                    content: {
                      type: 'text',
                      text: `请先调用 list_categories 查看可用分类，再围绕主题「${args.topic || ''}」撰写一篇高质量 Markdown 文章（在导语后加入 <!-- more -->），最后调用 create_article 发布。`,
                    },
                  },
                ],
              },
            };
          }
          if (name === 'polish_post') {
            return {
              jsonrpc: '2.0',
              id,
              result: {
                messages: [
                  {
                    role: 'user',
                    content: {
                      type: 'text',
                      text: `请调用 get_article 读取 ID=${args.articleId || ''} 的文章，优化其表达与排版并保留代码块，再调用 update_article 保存更新。`,
                    },
                  },
                ],
              },
            };
          }
          return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown prompt: ${name}` } };
        }

        default:
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32601, message: `Method not found: ${method}` },
          };
      }
    } catch (err: any) {
      this.logger.warn(`MCP error (${method}): ${err?.message || err}`);
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: String(err?.message || err),
        },
      };
    }
  }

  private async executeTool(name: string, args: Record<string, any>, user: any): Promise<any> {
    switch (name) {
      case 'list_articles':
        return this.articleProvider.getByOption(
          {
            page: Number(args.page) || 1,
            pageSize: Number(args.pageSize) || 10,
            category: args.category,
            tags: args.tags,
            title: args.title,
          } as any,
          false,
        );

      case 'get_article':
        if (args.pathname) {
          return this.articleProvider.getByPathName(String(args.pathname), 'admin');
        }
        return this.articleProvider.getById(Number(args.id), 'admin');

      case 'create_article': {
        const cat = String(args.category || '').trim() || '默认分类';
        const existingCats = (await this.categoryProvider.getAllCategories(false)) as string[];
        if (!existingCats.includes(cat)) {
          await this.categoryProvider.addOne(cat);
        }
        const created = await this.articleProvider.create({
          title: String(args.title || ''),
          content: String(args.content || ''),
          category: cat,
          tags: Array.isArray(args.tags) ? args.tags : [],
          top: Number(args.top || 0),
          hidden: Boolean(args.hidden),
          private: Boolean(args.private),
          password: args.password || '',
          pathname: args.pathname || '',
          cover: args.cover || '',
          copyright: args.copyright,
          author: args.author || user?.nickname || user?.name || '',
        } as any);
        await this.metaProvider.updateTotalWords('MCP 创建文章');
        this.isrProvider.activeAll('MCP 创建文章触发增量渲染');
        return created;
      }

      case 'update_article': {
        const id = Number(args.id);
        const existing = await this.articleProvider.getById(id, 'admin');
        if (existing) {
          await this.revisionProvider.createSnapshot({
            targetType: 'article',
            targetId: id,
            title: existing.title,
            content: existing.content,
            category: existing.category,
            tags: existing.tags,
            summary: 'MCP 更新前自动快照',
            author: existing.author,
          });
        }
        const { id: _ignored, ...patch } = args;
        const updated = await this.articleProvider.updateById(id, patch as any);
        await this.metaProvider.updateTotalWords('MCP 更新文章');
        this.isrProvider.activeAll('MCP 更新文章触发增量渲染');
        return updated;
      }

      case 'delete_article': {
        const res = await this.articleProvider.deleteById(Number(args.id));
        this.isrProvider.activeAll('MCP 删除文章触发增量渲染');
        return res;
      }

      case 'list_drafts':
        return this.draftProvider.getByOption({
          page: Number(args.page) || 1,
          pageSize: Number(args.pageSize) || 10,
          category: args.category,
          title: args.title,
        } as any);

      case 'create_draft': {
        const cat = String(args.category || '').trim() || '默认分类';
        const existingCats = (await this.categoryProvider.getAllCategories(false)) as string[];
        if (!existingCats.includes(cat)) {
          await this.categoryProvider.addOne(cat);
        }
        return this.draftProvider.create({
          title: String(args.title || ''),
          content: String(args.content || ''),
          category: cat,
          tags: Array.isArray(args.tags) ? args.tags : [],
          author: args.author || user?.nickname || user?.name || '',
        } as any);
      }

      case 'update_draft': {
        const id = Number(args.id);
        const { id: _ignored, ...patch } = args;
        return this.draftProvider.updateById(id, patch as any);
      }

      case 'publish_draft': {
        const id = Number(args.id);
        const draft = await this.draftProvider.findById(id);
        if (!draft) throw new Error(`草稿 #${id} 不存在`);
        const published = await this.articleProvider.create({
          title: draft.title,
          content: draft.content,
          category: draft.category,
          tags: draft.tags || [],
          author: draft.author,
          top: Number(args.top || 0),
          hidden: Boolean(args.hidden),
          private: Boolean(args.private),
          password: args.password || '',
          pathname: args.pathname || '',
          cover: args.cover || '',
        } as any);
        await this.draftProvider.deleteById(id);
        await this.metaProvider.updateTotalWords('MCP 发布草稿');
        this.isrProvider.activeAll('MCP 发布草稿触发增量渲染');
        return published;
      }

      case 'list_categories':
        return this.categoryProvider.getAllCategories(true);

      case 'create_category':
        return this.categoryProvider.addOne(String(args.name || '').trim());

      case 'list_tags':
        return this.tagProvider.getAllTags(true);

      case 'list_comments':
        return this.commentProvider.listAdminComments(args);

      case 'reply_comment':
        return this.commentProvider.replyAsAdmin(Number(args.id), String(args.comment || ''), user);

      case 'moderate_comment':
        return this.commentProvider.updateAdminComment(Number(args.id), {
          status: args.status,
          sticky: args.sticky,
        });

      case 'delete_comment':
        return this.commentProvider.deleteComment(Number(args.id));

      case 'list_images':
        return this.staticProvider.getByOption({
          page: Number(args.page) || 1,
          pageSize: Number(args.pageSize) || 20,
          staticType: 'img',
          view: 'admin',
        });

      case 'get_site_info': {
        const [siteInfo, activeTheme, plugins] = await Promise.all([
          this.metaProvider.getSiteInfo(),
          this.themeProvider.getActiveTheme(),
          this.pluginProvider.listPlugins(),
        ]);
        return {
          siteInfo,
          activeTheme: activeTheme ? { themeId: activeTheme.themeId, name: activeTheme.name } : null,
          enabledPlugins: plugins.filter((p) => p.enabled).map((p) => p.pluginId),
        };
      }

      case 'get_analytics': {
        const n = Number(args.overviewPageSize) || 10;
        return this.analysisProvider.getWelcomePageData('overview', n, n, n);
      }

      case 'list_revisions':
        return this.revisionProvider.listRevisions(
          args.targetType === 'draft' ? 'draft' : 'article',
          Number(args.targetId),
        );

      case 'restore_revision': {
        const restored = await this.revisionProvider.restoreRevision(Number(args.revisionId));
        this.isrProvider.activeAll('MCP 恢复历史版本触发增量渲染');
        return restored;
      }

      case 'polish_article':
        return this.aiProvider.polish(args as any);

      case 'trigger_isr':
        this.isrProvider.activeAll('MCP 手动触发增量渲染');
        return { triggered: true };

      default:
        throw new Error(`Unknown MCP tool: ${name}`);
    }
  }
}
