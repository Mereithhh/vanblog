---
title: 内置运营 Agent、AI 润色与 MCP Server
icon: robot
order: 1
---

VanBlog 作为 **AI 时代的新博客（AI-Native Blog）**，不仅内置了标准 **MCP Server（`/api/mcp` · 50 工具）** 与编辑器 **AI 润色抽屉**，更在 `v2.4.0` 推出了后台内置的 **交互式运营 Agent（`⌘J` / `Ctrl+J`）**——无需外接 IDE，直接在后台通过对话调用 50 个原生 MCP 工具、外接任意自定义 HTTP MCP Server 与自定义 Skills，完成写作润色、深度访客与内容分析、站点全量配置修改、主题插件切换与评论治理。

<!-- more -->

## 零、后台内置交互式运营 Agent（`v2.4.0+`）

在后台任意页面按 **`⌘J` / `Ctrl+J`** 或点击侧边栏 **VanBlog Agent** 即可唤出内置对话式运营面板：

- **复用现有 AI 配置**：直接复用 **站点管理 → 系统设置 → AI 助手 & MCP** 中配置的 OpenAI 兼容或 Anthropic 模型，无需额外 Sidecar 或本地脚本；
- **5 套内置 Skills + 自定义 Skills**：
  - `全能站务助手`：全能博客运营，兼顾内容、数据分析、站点配置与评论治理；
  - `数据分析与配置`：读取全量 PV/UV 趋势、热门阅读榜、内容健康度并直接调整站点信息/菜单/友链/主题/插件；
  - `写作与润色编辑`：起草草稿、续写、润色、归类、补标签与摘要，并自动感知当前正在编辑的草稿/文章 ID；
  - `评论巡检与回复`：拉取待审/最近评论与违禁词配置，识别广告灌水并按博主风格拟定回复；
  - `SEO & GEO 体检`：抽查文章摘要、标题、标签、分类结构，提出并执行面向搜索引擎与 AI 引用的优化方案；
  - 支持在「系统设置 → AI 助手 & MCP」中自由添加**外接自定义 Streamable HTTP MCP Server**（一键测试并发现工具）和**自定义 Agent Skills**；
- **读写分层与多端交互**：
  - 所有**只读工具**自动执行并经 `untrusted` 隔离边界包装，防范 Prompt Injection；
  - 所有**写操作 / 配置修改 / 发布 / 删除工具**默认暂停弹出审批卡片确认（也支持在当前会话手动开启自动执行）；
  - 桌面端支持右侧宽屏切换，移动端自动切换为原生底部抽屉，支持 Markdown 表格与 DeepSeek 思考过程折叠展示；演示模式（`VAN_BLOG_DEMO=true`）自动禁用执行。

---

## 一、编辑器内置 AI Agent 文章润色

### 1. 配置 AI 模型

进入后台 **站点管理 → 系统设置 → AI 助手 & MCP**：

- 开启 **启用 AI 润色**；
- 填写任意 OpenAI 兼容 API 地址（`Base URL`，如 OpenAI、DeepSeek、Claude Proxy、本地 Ollama `http://host:11434/v1` 等）；
- 填写 `API Key`、`模型名称` 与 `Temperature`；
- 点击 **测试连通性** 验证配置可用后保存。

![AI 润色与 MCP Server 配置](../assets/v1/v1-admin-ai-mcp.png)

### 2. 在编辑器中使用

打开任意文章或草稿编辑器，点击顶部工具栏 **「AI 润色」** 按钮：

- 支持内置指令：**全文润色、语法/错别字纠错、内容扩写、精简提炼、生成摘要、推荐标签、生成标题建议、翻译为英文、翻译为中文**，也可输入任意自定义润色提示词；
- 点击 **「替换编辑器正文」** 前，系统会**自动创建一条历史版本快照**，随时可在编辑器顶部「历史版本」抽屉中一键回滚。

![编辑器内置 AI Agent 文章润色抽屉](../assets/v1/v1-admin-editor-ai.png)

---

## 二、原生 MCP Server（`/api/mcp`）

VanBlog 实现了标准的 **Model Context Protocol（Streamable HTTP JSON-RPC 2.0）** 服务端，无需额外 Sidecar 或本地桥接脚本。

### 1. 生成 API Token

进入后台 **站点管理 → 系统设置 → Token 管理**，新建一个 API Token 并复制。

### 2. 客户端配置示例（Claude Code / Cursor / Antigravity）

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
