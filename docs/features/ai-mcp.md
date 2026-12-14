---
title: 内置运营 Agent、AI 润色与 MCP Server
icon: robot
order: 1
---

VanBlog 作为 **AI 时代的新博客（AI-Native Blog）**，不仅内置了标准 **MCP Server（`/api/mcp` · 50 工具）** 与编辑器 **AI 润色抽屉**，更在后台内置了支持 **全屏工作台（`/admin/agent`）** 与 **无遮罩可拖拽分栏（`⌘J` / `Ctrl+J`）** 的对话式运营 Agent——无需外接 IDE，直接在后台通过对话调用 50 个原生 MCP 工具、外接任意自定义 HTTP MCP Server 与自定义 Skills，完成写作润色、深度访客与内容分析、站点全量配置修改、主题插件切换与评论治理。

<!-- more -->

## 零、后台内置交互式运营 Agent（全屏 + 无遮罩可拖拽分栏）

VanBlog Agent 提供**两种无缝共享同一实时会话的交互模式**，随时一键互切、不丢失对话记录或待审批卡片：

### 1. 全屏沉浸工作台（`/admin/agent`）
点击左侧边栏 **VanBlog Agent**（或在分栏面板右上角点「全屏工作台」）进入专属宽屏界面：左侧常驻运营技能（Skills）、`50 原生工具` / `外部 MCP` 接入状态与执行安全策略，中央宽画布完整展示 DeepSeek 思考过程、并行工具调用轨迹、Markdown 数据表格与写操作审批卡。

![VanBlog Agent 全屏工作台：并行调用工具与写操作审批卡](/assets/v2/agent-fullscreen-light.webp)

### 2. 无遮罩可拖拽分栏停靠（`⌘J` / `Ctrl+J`）
在后台任意页面按 **`⌘J` / `Ctrl+J`** 或点击侧栏顶部的 **分栏对话 Agent** 按钮：

- **桌面端真分栏、零遮罩**：直接停靠在当前页面右侧，**不加黑幕遮罩、不阻断左侧任何点击或输入**——你可以一边在双模式编辑器里修改正文、或在文章列表页筛选文章，一边让右侧 Agent 盘点数据、补全标签或起草大纲；
- **自由拖拽调宽 + 自动感知上下文**：拖动左右分隔线可随时调整分栏宽度（自动持久化，双击分隔线还原默认宽度）；在编辑器中打开文章或草稿时，Agent 自动注入当前 `articleId` / `draftId` 上下文；
- **移动端原生底部抽屉**：窄屏下自动切换为贴手势的圆角底部抽屉，零横向溢出。

![编辑器旁无遮罩可拖拽分栏 Agent：边写正文边协作](/assets/v2/agent-split-editor-light.webp)

![文章管理页旁无遮罩分栏 Agent：并排盘点与站点运营](/assets/v2/agent-split-articles-light.webp)

### 3. Skills、外接自定义 MCP 与人机协作安全护栏

- **5 套内置 Skills + 自定义 Skills**：
  - `全能站务助手`：兼顾内容创作、数据分析、站点配置与评论治理；
  - `数据分析与配置`：读取全量 PV/UV 趋势、热门阅读榜、内容健康度并直接调整站点信息/菜单/友链/主题/插件；
  - `写作与润色编辑`：起草草稿、续写、去 AI 味润色、补标签与摘要，自动感知当前编辑器文章；
  - `评论巡检与回复`：拉取待审/最近评论与违禁词配置，识别广告灌水并按博主风格拟定回复；
  - `SEO & GEO 体检`：检查文章摘要、标题、标签、分类碎片与 GEO 结构化建议；
  - 支持在「系统设置 → AI 助手 & MCP」中自由添加**外接自定义 Streamable HTTP MCP Server**（一键「测试并发现工具」）与**自定义 Skills**；
- **读写分层防越权**：
  - 所有**只读工具**自动执行并经 `<tool_output untrusted="true">` 隔离边界包装，防范评论或外部内容 Prompt Injection；
  - 所有**写操作 / 配置修改 / 发布 / 删除工具**默认暂停弹出「批准/拒绝」审批卡并展示完整 JSON 参数（也可在当前会话手动开启自动执行）；演示模式（`VAN_BLOG_DEMO=true`）自动禁用执行。

---

## 一、配置 AI 模型与外接自定义 MCP

进入后台 **站点管理 → 系统设置 → AI 助手 & MCP**：

- 一键套用 **DeepSeek / DeepSeek R1 / OpenAI / Anthropic / OpenRouter / Ollama** 快捷预设，填写 `API Key` 后点击 **测试连接** 并保存；
- 在下方 **外接自定义 MCP Server** 卡片中添加任意 Streamable HTTP JSON-RPC 2.0 MCP Server（搜索、GitHub、Notion、Fetch 或自建服务），点击 **测试并发现工具** 实时展示工具清单，保存后内置 Agent 即可直接调用。

![AI 模型预设与外接 Streamable HTTP MCP 实时发现工具](/assets/v2/admin-ai-mcp-settings-light.webp)

### 编辑器内划词 Diff 润色

打开任意文章或草稿编辑器，点击顶部工具栏 **「AI 润色」** 或在正文中划词即可改写、纠错、精简、翻译或生成摘要；替换正文前会**自动创建一条历史版本快照**，支持逐行 Diff 对比与随时回滚。

---

## 二、原生 MCP Server（`/api/mcp` · 50 个工具）

VanBlog 实现了标准的 **Model Context Protocol（Streamable HTTP JSON-RPC 2.0）** 服务端，无需额外 Sidecar 或本地桥接脚本。

### 1. 生成 API Token

进入后台 **站点管理 → 系统设置 → Token 管理**，新建一个 API Token 并复制。

### 2. 客户端配置示例（Claude Code / Cursor / Codex）

```json
{
  "mcpServers": {
    "vanblog": {
      "type": "http",
      "url": "https://your-blog.com/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_VANBLOG_API_TOKEN"
      }
    }
  }
}
```

> 鉴权同时兼容 `Authorization: Bearer <TOKEN>` 与 `token: <TOKEN>` 两种请求头；`GET /api/mcp` 可直接查看当前站点的 MCP 能力清单。

### 3. 内置 50 个 MCP 工具一览

| 类别 | 工具名 | 说明 |
| --- | --- | --- |
| **文章与草稿** | `list_articles` / `get_article` / `create_article` / `update_article` / `delete_article` / `list_drafts` / `get_draft` / `create_draft` / `update_draft` / `publish_draft` | 列表检索、读取、发布、更新（自动存历史版本 + 触发 ISR）、草稿管理与软删除 |
| **分类与标签** | `list_categories` / `create_category` / `update_category` / `delete_category` / `list_tags` / `rename_tag` | 查询、创建、重命名、合并标签与分类治理 |
| **评论与反垃圾** | `list_comments` / `reply_comment` / `moderate_comment` / `delete_comment` / `get_comment_settings` / `update_comment_settings` | 筛选评论、博主回复、审核/置顶/删除、查看和修改违禁词等评论配置 |
| **站点全量配置** | `get_site_info` / `update_site_info` / `get_menus` / `update_menus` / `list_friend_links` / `upsert_friend_link` / `delete_friend_link` / `list_socials` / `upsert_social` / `delete_social` / `get_about` / `update_about` / `list_custom_pages` / `upsert_custom_page` / `delete_custom_page` / `get_layout_config` / `update_layout_config` | 读写站点元数据、多级导航菜单、友链、社交链接、关于页、自定义页面与自定义 CSS/JS/Head |
| **主题与插件** | `list_themes` / `activate_theme` / `update_theme_config` / `list_plugins` / `update_plugin` | 切换前台主题、调整主题样式/参数、启停与配置内置/自定义插件 |
| **深度数据分析** | `get_analytics`（`all` / `overview` / `viewer` / `article` / `health`） | 访客 PV/UV 趋势、热门阅读榜、分类/标签分布、无标签与大小写重复标签体检、评论状态统计 |
| **版本、图床与运维** | `list_revisions` / `restore_revision` / `list_images` / `polish_article` / `trigger_isr` | 历史版本回滚、图床查询、AI 润色与全站 ISR 刷新 |

同时暴露站点只读 Resources（文章列表、站点元信息、活跃主题与插件）及常用写作 Prompts（技术博客润色、周报整理、摘要生成）。
