import { isDemoSite } from 'src/utils/demo';
import { Injectable, Logger, Optional } from '@nestjs/common';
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
import { publicPluginConfig, PluginProvider } from '../plugin/plugin.provider';
import { AiProvider } from '../ai/ai.provider';
import { SettingProvider } from '../setting/setting.provider';
import { CustomPageProvider } from '../customPage/customPage.provider';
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

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
}

const MCP_PROTOCOL_VERSION = '2025-03-26';

export const MCP_READ_ONLY_TOOLS = new Set<string>([
  'list_articles',
  'get_article',
  'list_drafts',
  'get_draft',
  'list_categories',
  'list_tags',
  'list_comments',
  'get_comment_settings',
  'list_images',
  'get_site_info',
  'get_menus',
  'list_friend_links',
  'list_socials',
  'get_about',
  'list_custom_pages',
  'get_layout_config',
  'list_themes',
  'list_plugins',
  'get_analytics',
  'list_revisions',
  'polish_article',
]);

export const MCP_TOOLS: McpToolDefinition[] = [
  // --- Articles ---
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
  // --- Drafts ---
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
    name: 'get_draft',
    description: '获取单篇草稿的完整内容与元信息。',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'number', description: '草稿 ID' },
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
  // --- Categories & Tags ---
  {
    name: 'list_categories',
    description: '获取站点所有分类列表（含排序、隐藏、加密属性）。',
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
    name: 'update_category',
    description: '重命名分类或更新分类属性（隐藏/加密/排序，改名会自动同步所有文章和草稿）。',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', description: '原分类名称' },
        newName: { type: 'string', description: '新分类名称（可选）' },
        hidden: { type: 'boolean', description: '是否在前台隐藏该分类' },
        private: { type: 'boolean', description: '是否加密分类' },
        password: { type: 'string', description: '加密密码' },
        order: { type: 'number', description: '排序权重' },
      },
    },
  },
  {
    name: 'delete_category',
    description: '删除空分类（若该分类下仍有文章则会报错保护）。',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: { name: { type: 'string', description: '要删除的分类名称' } },
    },
  },
  {
    name: 'list_tags',
    description: '获取站点所有文章标签。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'rename_tag',
    description: '全局重命名或合并标签（自动批量更新所有带该标签的文章，若目标标签已存在则合并去重）。',
    inputSchema: {
      type: 'object',
      required: ['oldName', 'newName'],
      properties: {
        oldName: { type: 'string', description: '旧标签名' },
        newName: { type: 'string', description: '新标签名' },
      },
    },
  },
  // --- Comments & Moderation ---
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
    name: 'get_comment_settings',
    description: '读取站点评论/Waline 配置（含违禁词、审核开关、登录要求等，自动脱敏密钥）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_comment_settings',
    description: '更新站点评论/Waline 配置（如违禁词列表 forbiddenWords、forceLoginComment、otherConfig 等）。',
    inputSchema: {
      type: 'object',
      properties: {
        forbiddenWords: {
          type: 'array',
          items: { type: 'string' },
          description: '违禁词数组',
        },
        forceLoginComment: { type: 'boolean', description: '是否强制登录后评论' },
        otherConfig: { type: 'string', description: '附加配置 JSON 字符串（如 COMMENT_AUDIT 等）' },
        email: { type: 'string', description: '博主通知邮箱' },
      },
    },
  },
  // --- Media ---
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
  // --- Site Info, Navigation, Links, Socials, Pages, Layout ---
  {
    name: 'get_site_info',
    description: '获取站点完整配置（站点名、描述、URL、作者、功能开关、备案、分页、友链说明）以及活跃主题/插件与导航概览。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_site_info',
    description: '修改站点核心配置（站点名、描述、作者、Logo、Favicon、BaseURL、评论/捐赠/RSS/友链/后台入口开关、分页数等），自动触发 ISR。',
    inputSchema: {
      type: 'object',
      properties: {
        siteName: { type: 'string' },
        siteDesc: { type: 'string' },
        author: { type: 'string' },
        authorDesc: { type: 'string' },
        authorLogo: { type: 'string' },
        authorLogoDark: { type: 'string' },
        siteLogo: { type: 'string' },
        siteLogoDark: { type: 'string' },
        favicon: { type: 'string' },
        baseUrl: { type: 'string' },
        since: { type: 'string' },
        beianNumber: { type: 'string' },
        beianUrl: { type: 'string' },
        gaAnalysisId: { type: 'string' },
        baiduAnalysisId: { type: 'string' },
        enableComment: { type: 'string', enum: ['true', 'false'] },
        showSubMenu: { type: 'string', enum: ['true', 'false'] },
        showAdminButton: { type: 'string', enum: ['true', 'false'] },
        showFriends: { type: 'string', enum: ['true', 'false'] },
        showCopyRight: { type: 'string', enum: ['true', 'false'] },
        showDonateInfo: { type: 'string', enum: ['true', 'false'] },
        showDonateButton: { type: 'string', enum: ['true', 'false'] },
        showRSS: { type: 'string', enum: ['true', 'false'] },
        showEditButton: { type: 'string', enum: ['true', 'false'] },
        showExpirationReminder: { type: 'string', enum: ['true', 'false'] },
        openArticleLinksInNewWindow: { type: 'string', enum: ['true', 'false'] },
        defaultTheme: { type: 'string', enum: ['auto', 'light', 'dark'] },
        articlesPerPage: { type: 'number' },
        friendLinkIntro: { type: 'string' },
        friendLinkApplyContent: { type: 'string' },
        aboutTitle: { type: 'string' },
      },
    },
  },
  {
    name: 'get_menus',
    description: '获取站点顶部导航栏菜单配置（支持多级下拉菜单）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_menus',
    description: '先用 get_menus 读取完整菜单，保留未修改的子项和隐藏项，再提交完整 data 数组。支持 children 子菜单和 hidden 隐藏，自动刷新前台。',
    inputSchema: {
      type: 'object',
      required: ['data'],
      properties: {
        data: {
          type: 'array',
          description: '完整菜单数组。一级 level 为 0，二级为 1。各级可设 hidden，隐藏父项会一起隐藏子项。',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              name: { type: 'string' },
              value: { type: 'string' },
              level: { type: 'number' },
              hidden: { type: 'boolean' },
              children: { type: 'array', items: { type: 'object', description: '二级菜单，包含 id, name, value, level, hidden' } },
            },
          },
        },
      },
    },
  },
  {
    name: 'list_friend_links',
    description: '列出所有友情链接。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_friend_link',
    description: '新增或更新一条友情链接（通过 name 或 oldName 匹配更新），自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['name', 'url'],
      properties: {
        name: { type: 'string', description: '站点名称' },
        url: { type: 'string', description: '站点链接' },
        desc: { type: 'string', description: '站点简介' },
        logo: { type: 'string', description: '头像/Logo URL' },
        oldName: { type: 'string', description: '修改名称时传原名称' },
      },
    },
  },
  {
    name: 'delete_friend_link',
    description: '按名称删除一条友情链接，自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: { name: { type: 'string', description: '友链名称' } },
    },
  },
  {
    name: 'list_socials',
    description: '列出站点所有社交链接（GitHub、邮箱、B站、微信或自定义社交方式）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_social',
    description: '新增或更新一条社交链接（type 支持 github/bilibili/email/gitee/wechat/wechat-dark/custom），自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['type', 'value'],
      properties: {
        type: { type: 'string' },
        value: { type: 'string' },
        id: { type: 'string', description: 'custom 社交项唯一 ID（可选）' },
        label: { type: 'string', description: 'custom 社交项展示名' },
        icon: { type: 'string', description: 'custom 社交项图标名或 URL' },
      },
    },
  },
  {
    name: 'delete_social',
    description: '删除一条社交链接（内置传 type，自定义传 id）。',
    inputSchema: {
      type: 'object',
      required: ['type'],
      properties: { type: { type: 'string', description: '社交类型或自定义 ID' } },
    },
  },
  {
    name: 'get_about',
    description: '读取站点「关于我」(/about) 页面的 Markdown 正文。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_about',
    description: '更新站点「关于我」(/about) 页面的 Markdown 内容，自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['content'],
      properties: { content: { type: 'string', description: 'Markdown 内容' } },
    },
  },
  {
    name: 'list_custom_pages',
    description: '列出所有自定义页面（/c/<path>）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'upsert_custom_page',
    description: '创建或更新自定义页面（path 如 /resume，支持 file/folder 类型和 HTML 内容）。',
    inputSchema: {
      type: 'object',
      required: ['name', 'path'],
      properties: {
        name: { type: 'string', description: '页面名称' },
        path: { type: 'string', description: '路由路径，如 /resume' },
        type: { type: 'string', enum: ['file', 'folder'], default: 'file' },
        html: { type: 'string', description: 'HTML 内容' },
      },
    },
  },
  {
    name: 'delete_custom_page',
    description: '按路径删除一个自定义页面。',
    inputSchema: {
      type: 'object',
      required: ['path'],
      properties: { path: { type: 'string', description: '页面路径，如 /resume' } },
    },
  },
  {
    name: 'get_layout_config',
    description: '读取站点全局自定义注入代码（自定义 CSS、Script、HTML、Head 标签）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_layout_config',
    description: '更新站点全局自定义注入代码（css / script / html / head），自动触发 ISR。',
    inputSchema: {
      type: 'object',
      properties: {
        css: { type: 'string', description: '自定义 CSS' },
        script: { type: 'string', description: '自定义 JS' },
        html: { type: 'string', description: '自定义 HTML' },
        head: { type: 'string', description: '自定义 <head> 标签片段' },
      },
    },
  },
  // --- Themes & Plugins ---
  {
    name: 'list_themes',
    description: '列出所有已安装主题（含启用状态、描述、当前配置及可配 schema）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'activate_theme',
    description: '切换并激活指定 themeId 的前台主题，自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['themeId'],
      properties: { themeId: { type: 'string', description: '主题 ID，如 default / vanblog-v2 / atelier-bento' } },
    },
  },
  {
    name: 'update_theme_config',
    description:
      '修改指定主题的配置项（如 accentColor、fontFamily、articleSize 14–24、articleLeading 1.3–2.4、recentPosts、recentComments、widgetTitle、widgetText、widgetLink、adPosition (sidebar/footer/off)、adTitle、adLink、adImage、codeTheme、centeredLayout、customCss/Head/Script），自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['themeId'],
      properties: {
        themeId: { type: 'string', description: '主题 ID' },
        config: { type: 'object', description: '主题配置对象（与现有配置合并）' },
        customCss: { type: 'string' },
        customHead: { type: 'string' },
        customScript: { type: 'string' },
      },
    },
  },
  {
    name: 'list_plugins',
    description: '列出所有已安装插件（含启停状态、当前配置及可配 schema）。',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_plugin',
    description: '启用/停用指定插件，或修改插件配置项（如阅读进度条颜色、SEO JSON-LD 开关等），自动触发 ISR。',
    inputSchema: {
      type: 'object',
      required: ['pluginId'],
      properties: {
        pluginId: { type: 'string', description: '插件 ID' },
        enabled: { type: 'boolean', description: '是否启用' },
        config: { type: 'object', description: '插件配置对象（与现有配置合并）' },
      },
    },
  },
  // --- Deep Analytics & Health ---
  {
    name: 'get_analytics',
    description: '深度分析站点用户访问与内容健康数据：支持 overview（总览与每日趋势）、viewer（总 PV/UV、热门阅读榜、最近访问）、article（分类占比与高频标签）、health（无标签文章、缺摘要文章、重复大小写标签、评论状态分布）或 all（全量报告）。',
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          enum: ['all', 'overview', 'viewer', 'article', 'health'],
          description: '分析维度，默认 all 返回综合深度报告',
        },
        overviewPageSize: { type: 'number', description: '排行榜与趋势返回数量，默认 10' },
      },
    },
  },
  // --- Revisions, AI Polish, ISR ---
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

function sanitizeWalineSetting(raw: any): Record<string, any> {
  if (!raw || typeof raw !== 'object') return {};
  const clone: Record<string, any> = { ...raw };
  for (const key of Object.keys(clone)) {
    if (/pass|secret|token|key|webhook/i.test(key) && clone[key]) {
      clone[key] = '********';
    }
  }
  return clone;
}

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
    @Optional() private readonly settingProvider?: SettingProvider,
    @Optional() private readonly customPageProvider?: CustomPageProvider,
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
                version: version || '2.4.0',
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
                {
                  uri: 'vanblog://analytics',
                  name: 'VanBlog Deep Analytics',
                  mimeType: 'application/json',
                  description: 'Traffic overview, top posts, taxonomy stats, and content health',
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
          } else if (uri === 'vanblog://analytics') {
            payload = await this.buildDeepAnalytics('all', 10);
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
                {
                  name: 'site_health_audit',
                  description: '分析站点流量、热门文章、评论与分类标签健康度并给出优化方案',
                  arguments: [],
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
          if (name === 'site_health_audit') {
            return {
              jsonrpc: '2.0',
              id,
              result: {
                messages: [
                  {
                    role: 'user',
                    content: {
                      type: 'text',
                      text: '请调用 get_analytics(scope="all") 和 get_site_info，全面分析站点访客趋势、热门文章、无标签/缺摘要文章与评论积压情况，输出按优先级排序的可执行优化清单。',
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

  private async buildContentHealth() {
    const allArticles: any[] = (await this.articleProvider.getAll?.('list', true)) || [];
    const untagged: Array<{ id: number; title: string; category: string }> = [];
    const hiddenCount = allArticles.filter((a) => a.hidden).length;
    const privateCount = allArticles.filter((a) => a.private).length;
    const topCount = allArticles.filter((a) => Number(a.top) > 0).length;

    const tagFreq = new Map<string, number>();
    for (const a of allArticles) {
      const tags = Array.isArray(a.tags) ? a.tags.filter(Boolean) : [];
      if (tags.length === 0 && !a.hidden) {
        untagged.push({ id: a.id, title: a.title, category: a.category });
      }
      for (const t of tags) {
        tagFreq.set(t, (tagFreq.get(t) || 0) + 1);
      }
    }

    // Detect case-variant duplicate tags (e.g. "docker" vs "Docker")
    const lowerGroups = new Map<string, string[]>();
    for (const tag of tagFreq.keys()) {
      const key = tag.toLowerCase();
      const arr = lowerGroups.get(key) || [];
      arr.push(tag);
      lowerGroups.set(key, arr);
    }
    const caseDuplicateTags = Array.from(lowerGroups.values()).filter((g) => g.length > 1);
    const singleUseTagsCount = Array.from(tagFreq.values()).filter((n) => n === 1).length;

    // Comment breakdown (best-effort if commentProvider supports listAdminComments)
    let commentsSummary: Record<string, number> | null = null;
    if (typeof this.commentProvider?.listAdminComments === 'function') {
      try {
        const [approved, waiting, spam] = await Promise.all([
          this.commentProvider.listAdminComments({ page: 1, pageSize: 1, status: 'approved' }),
          this.commentProvider.listAdminComments({ page: 1, pageSize: 1, status: 'waiting' }),
          this.commentProvider.listAdminComments({ page: 1, pageSize: 1, status: 'spam' }),
        ]);
        commentsSummary = {
          approved: Number((approved as any)?.total || 0),
          waiting: Number((waiting as any)?.total || 0),
          spam: Number((spam as any)?.total || 0),
        };
      } catch {
        commentsSummary = null;
      }
    }

    return {
      totalArticles: allArticles.length,
      publicArticles: allArticles.length - hiddenCount,
      hiddenArticles: hiddenCount,
      privateArticles: privateCount,
      pinnedArticles: topCount,
      untaggedPublicCount: untagged.length,
      untaggedSample: untagged.slice(0, 20),
      uniqueTagsCount: tagFreq.size,
      singleUseTagsCount,
      caseDuplicateTags,
      commentsSummary,
    };
  }

  private async buildDeepAnalytics(scope: string, n: number) {
    const safeScope = ['all', 'overview', 'viewer', 'article', 'health'].includes(scope)
      ? scope
      : 'all';
    if (safeScope === 'overview') {
      return this.analysisProvider.getWelcomePageData('overview', n, n, n);
    }
    if (safeScope === 'viewer') {
      return this.analysisProvider.getWelcomePageData('viewer', n, n, n);
    }
    if (safeScope === 'article') {
      return this.analysisProvider.getWelcomePageData('article', n, n, n);
    }
    if (safeScope === 'health') {
      return this.buildContentHealth();
    }
    const [overview, viewer, article, health] = await Promise.all([
      this.analysisProvider.getWelcomePageData('overview', n, n, n),
      this.analysisProvider.getWelcomePageData('viewer', n, n, n),
      this.analysisProvider.getWelcomePageData('article', n, n, n),
      this.buildContentHealth(),
    ]);
    return { overview, viewer, article, health };
  }

  async executeTool(name: string, args: Record<string, any>, user: any): Promise<any> {
    if (isDemoSite() && (!MCP_READ_ONLY_TOOLS.has(name) || name === 'polish_article')) {
      throw new Error('演示站禁止执行写入和模型调用');
    }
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
        this.pluginProvider.articlePublished(created);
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
        if (updated?.matchedCount !== 0) {
          const article = await this.articleProvider.getById(id, 'admin');
          if (article)
            this.pluginProvider
              .runHook('afterUpdateArticle', { article })
              .catch(() => this.logger.warn('Failed to dispatch article update hooks'));
        }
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

      case 'get_draft':
        return this.draftProvider.findById(Number(args.id));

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
        if (draft.private && !String(args.password || '').trim())
          throw new Error('请先为受保护草稿设置密码');
        const published = await this.articleProvider.create({
          editors: draft.editors,
          series: draft.series,
          chapter: draft.chapter,
          authorUrl: draft.authorUrl,
          disableComments: draft.disableComments,
          title: draft.title,
          content: draft.content,
          category: draft.category,
          tags: draft.tags || [],
          author: draft.author,
          top: Number(args.top || 0),
          hidden: Boolean(args.hidden ?? draft.hidden),
          private: Boolean(draft.private || args.private),
          password: args.password || '',
          pathname: args.pathname ?? draft.pathname ?? '',
          cover: args.cover ?? draft.cover ?? '',
        } as any);
        await this.draftProvider.deleteById(id);
        await this.metaProvider.updateTotalWords('MCP 发布草稿');
        this.isrProvider.activeAll('MCP 发布草稿触发增量渲染');
        this.pluginProvider.articlePublished(published);
        return published;
      }

      case 'list_categories':
        return this.categoryProvider.getAllCategories(true);

      case 'create_category': {
        const name = String(args.name || '').trim();
        await this.categoryProvider.addOne(name);
        this.isrProvider.activeAll('MCP 新建分类触发增量渲染');
        return { created: name };
      }

      case 'update_category': {
        const name = String(args.name || '').trim();
        const patch: Record<string, any> = {};
        if (args.newName) patch.name = String(args.newName).trim();
        if (args.hidden !== undefined) patch.hidden = Boolean(args.hidden);
        if (args.private !== undefined) patch.private = Boolean(args.private);
        if (args.password !== undefined) patch.password = String(args.password);
        if (args.order !== undefined) patch.order = Number(args.order);
        await this.categoryProvider.updateCategoryByName(name, patch as any);
        this.isrProvider.activeAll('MCP 更新分类触发增量渲染');
        return { updated: true, name, patch };
      }

      case 'delete_category': {
        const name = String(args.name || '').trim();
        await this.categoryProvider.deleteOne(name);
        this.isrProvider.activeAll('MCP 删除分类触发增量渲染');
        return { deleted: name };
      }

      case 'list_tags':
        return this.tagProvider.getAllTags(true);

      case 'rename_tag': {
        const oldName = String(args.oldName || '').trim();
        const newName = String(args.newName || '').trim();
        if (!oldName || !newName) throw new Error('oldName 和 newName 不能为空');
        const res = await this.tagProvider.updateTagByName(oldName, newName);
        this.isrProvider.activeAll('MCP 重命名标签触发增量渲染');
        return res;
      }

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

      case 'get_comment_settings': {
        if (!this.settingProvider) throw new Error('SettingProvider 不可用');
        const raw = await this.settingProvider.getWalineSetting();
        return sanitizeWalineSetting(raw);
      }

      case 'update_comment_settings': {
        if (!this.settingProvider) throw new Error('SettingProvider 不可用');
        const patch: Record<string, any> = {};
        if (Array.isArray(args.forbiddenWords)) patch.forbiddenWords = args.forbiddenWords;
        if (args.forceLoginComment !== undefined) patch.forceLoginComment = Boolean(args.forceLoginComment);
        if (args.otherConfig !== undefined) patch.otherConfig = String(args.otherConfig);
        if (args.email !== undefined) patch.email = String(args.email);
        await this.settingProvider.updateWalineSetting(patch as any);
        const next = await this.settingProvider.getWalineSetting();
        return sanitizeWalineSetting(next);
      }

      case 'list_images':
        return this.staticProvider.getByOption({
          page: Number(args.page) || 1,
          pageSize: Number(args.pageSize) || 20,
          staticType: 'img',
          view: 'admin',
        });

      case 'get_site_info': {
        const [siteInfo, activeTheme, plugins, menus] = await Promise.all([
          this.metaProvider.getSiteInfo(),
          this.themeProvider.getActiveTheme(),
          this.pluginProvider.listPlugins(),
          this.settingProvider ? this.settingProvider.getMenuSetting() : Promise.resolve(null),
        ]);
        return {
          siteInfo,
          activeTheme: activeTheme
            ? { themeId: activeTheme.themeId, name: activeTheme.name, config: activeTheme.config }
            : null,
          enabledPlugins: plugins.filter((p) => p.enabled).map((p) => p.pluginId),
          menus: menus?.data || [],
        };
      }

      case 'update_site_info': {
        const { name: _n, password: _p, ...safePatch } = args || {};
        await this.metaProvider.updateSiteInfo(safePatch as any);
        this.isrProvider.activeAll('MCP 更新站点信息触发增量渲染');
        return this.metaProvider.getSiteInfo();
      }

      case 'get_menus': {
        if (!this.settingProvider) throw new Error('SettingProvider 不可用');
        return (await this.settingProvider.getMenuSetting()) || { data: [] };
      }

      case 'update_menus': {
        if (!this.settingProvider) throw new Error('SettingProvider 不可用');
        if (!Array.isArray(args.data)) throw new Error('data 必须是菜单数组');
        await this.settingProvider.updateMenuSetting({ data: args.data } as any);
        this.isrProvider.activeAll('MCP 更新导航菜单触发增量渲染');
        return this.settingProvider.getMenuSetting();
      }

      case 'list_friend_links':
        return (await this.metaProvider.getLinks()) || [];

      case 'upsert_friend_link': {
        await this.metaProvider.addOrUpdateLink({
          name: String(args.name || '').trim(),
          url: String(args.url || '').trim(),
          desc: args.desc !== undefined ? String(args.desc) : '',
          logo: args.logo !== undefined ? String(args.logo) : '',
          oldName: args.oldName ? String(args.oldName) : undefined,
        });
        this.isrProvider.activeAll('MCP 更新友链触发增量渲染');
        return this.metaProvider.getLinks();
      }

      case 'delete_friend_link': {
        await this.metaProvider.deleteLink(String(args.name || '').trim());
        this.isrProvider.activeAll('MCP 删除友链触发增量渲染');
        return this.metaProvider.getLinks();
      }

      case 'list_socials':
        return (await this.metaProvider.getSocials()) || [];

      case 'upsert_social': {
        await this.metaProvider.addOrUpdateSocial({
          type: String(args.type || '').trim() as any,
          value: String(args.value ?? ''),
          id: args.id ? String(args.id) : undefined,
          label: args.label ? String(args.label) : undefined,
          icon: args.icon ? String(args.icon) : undefined,
        });
        this.isrProvider.activeAll('MCP 更新社交链接触发增量渲染');
        return this.metaProvider.getSocials();
      }

      case 'delete_social': {
        await this.metaProvider.deleteSocial(String(args.type || '').trim() as any);
        this.isrProvider.activeAll('MCP 删除社交链接触发增量渲染');
        return this.metaProvider.getSocials();
      }

      case 'get_about':
        return (await this.metaProvider.getAbout()) || { content: '' };

      case 'update_about': {
        await this.metaProvider.updateAbout(String(args.content ?? ''));
        this.isrProvider.activeAll('MCP 更新关于页面触发增量渲染');
        return this.metaProvider.getAbout();
      }

      case 'list_custom_pages': {
        if (!this.customPageProvider) throw new Error('CustomPageProvider 不可用');
        return this.customPageProvider.getAll();
      }

      case 'upsert_custom_page': {
        if (!this.customPageProvider) throw new Error('CustomPageProvider 不可用');
        const path = String(args.path || '').trim();
        const existing = await this.customPageProvider.getCustomPageByPath(path);
        const dto: any = {
          name: String(args.name || '').trim(),
          path,
          type: args.type === 'folder' ? 'folder' : 'file',
          html: args.html !== undefined ? String(args.html) : existing?.html || '',
        };
        if (existing) {
          await this.customPageProvider.updateCustomPage({ ...dto, _id: (existing as any)._id });
        } else {
          await this.customPageProvider.createCustomPage(dto);
        }
        this.isrProvider.activeAll('MCP 更新自定义页面触发增量渲染');
        return this.customPageProvider.getCustomPageByPath(path);
      }

      case 'delete_custom_page': {
        if (!this.customPageProvider) throw new Error('CustomPageProvider 不可用');
        const path = String(args.path || '').trim();
        await this.customPageProvider.deleteByPath(path);
        this.isrProvider.activeAll('MCP 删除自定义页面触发增量渲染');
        return { deleted: path };
      }

      case 'get_layout_config': {
        if (!this.settingProvider) throw new Error('SettingProvider 不可用');
        return (await this.settingProvider.getLayoutSetting()) || { css: '', script: '', html: '', head: '' };
      }

      case 'update_layout_config': {
        if (!this.settingProvider) throw new Error('SettingProvider 不可用');
        const patch: Record<string, any> = {};
        if (args.css !== undefined) patch.css = String(args.css);
        if (args.script !== undefined) patch.script = String(args.script);
        if (args.html !== undefined) patch.html = String(args.html);
        if (args.head !== undefined) patch.head = String(args.head);
        await this.settingProvider.updateLayoutSetting(patch as any);
        this.isrProvider.activeAll('MCP 更新自定义布局代码触发增量渲染');
        return this.settingProvider.getLayoutSetting();
      }

      case 'list_themes': {
        const themes = await this.themeProvider.listThemes();
        return themes.map((t: any) => ({
          themeId: t.themeId,
          name: t.name,
          description: t.description,
          active: Boolean(t.active),
          builtin: Boolean(t.builtin),
          config: t.config || {},
          configSchema: t.manifest?.configSchema || [],
        }));
      }

      case 'activate_theme': {
        const theme = await this.themeProvider.activateTheme(String(args.themeId || '').trim());
        return { themeId: theme?.themeId, name: theme?.name, active: true };
      }

      case 'update_theme_config': {
        const themeId = String(args.themeId || '').trim();
        const updated = await this.themeProvider.updateTheme(themeId, {
          config: args.config,
          customCss: args.customCss,
          customHead: args.customHead,
          customScript: args.customScript,
        });
        return {
          themeId: updated?.themeId,
          name: updated?.name,
          config: updated?.config,
        };
      }

      case 'list_plugins': {
        const plugins = await this.pluginProvider.listPlugins();
        return plugins.map((p: any) => ({
          pluginId: p.pluginId,
          name: p.name,
          description: p.description,
          enabled: Boolean(p.enabled),
          builtin: Boolean(p.builtin),
          config: publicPluginConfig(p),
          configSchema: p.manifest?.configSchema || [],
        }));
      }

      case 'update_plugin': {
        const pluginId = String(args.pluginId || '').trim();
        const updated = await this.pluginProvider.updatePlugin(pluginId, {
          enabled: typeof args.enabled === 'boolean' ? args.enabled : undefined,
          config: args.config,
        });
        return {
          pluginId: updated?.pluginId,
          name: updated?.name,
          enabled: Boolean(updated?.enabled),
          config: publicPluginConfig(updated),
        };
      }

      case 'get_analytics': {
        const n = Number(args.overviewPageSize) || 10;
        const scope = String(args.scope || 'all');
        return this.buildDeepAnalytics(scope, n);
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
