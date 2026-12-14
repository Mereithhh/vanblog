---
title: 内置运营 Agent、AI 润色与 MCP Server
icon: robot
order: 1
---

VanBlog 作为 **AI 时代的新博客（AI-Native Blog）**，不仅内置了标准 **MCP Server（`/api/mcp`）** 与编辑器 **AI 润色抽屉**，更在 `v2.4.0` 推出了后台内置的 **交互式运营 Agent（`⌘J` / `Ctrl+J`）**——无需外接 IDE，直接在后台通过对话调用 23 个 MCP 工具和内置 Skills 完成写作、润色、评论审核、SEO/GEO 优化与站点巡检。

<!-- more -->

## 零、后台内置交互式运营 Agent（`v2.4.0+`）

在后台任意页面按 **`⌘J` / `Ctrl+J`** 或点击侧边栏 **VanBlog Agent** 即可唤出内置对话式运营面板：

- **复用现有 AI 配置**：直接复用 **站点管理 → 系统设置 → AI 助手 & MCP** 中配置的 OpenAI 兼容或 Anthropic 模型，无需额外 Sidecar 或本地脚本；
- **4 套内置 Skills**：
  - `综合运营`：全能博客运营，兼顾内容、评论、数据与站点状态；
  - `写作与润色`：起草草稿、续写、润色、归类、补标签与摘要，并自动感知当前正在编辑的草稿/文章 ID；
  - `评论审核`：拉取待审/最近评论，识别广告灌水并按博主风格拟定回复；
  - `SEO / GEO 诊断`：抽查文章摘要、标题、标签、分类结构，提出面向搜索引擎与 AI 引用的优化方案；
- **读写分层与人工审批护栏**：
  - 所有**只读工具**（文章/草稿/评论/分类/标签/历史版本/图床/站点概览/访客统计）自动执行，返回内容经 untrusted 隔离边界包装以防范评论/正文中的 Prompt Injection；
  - 所有**写操作 / 发布 / 审核 / 删除工具**均自动暂停，展示参数预览卡片，必须由你在界面点击 **「确认执行」** 后才落库；
  - 严格限定在 VanBlog 的 23 个业务工具沙箱内，不暴露宿主机 Shell 或文件系统；演示模式（`VAN_BLOG_DEMO=true`）自动禁用执行。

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

### 3. 内置 23 个 MCP 工具一览

| 类别 | 工具名 | 说明 |
| --- | --- | --- |
| **文章管理** | `list_articles` / `get_article` / `create_article` / `update_article` / `delete_article` | 列表检索、读取、发布、更新（自动存历史版本 + 触发 ISR）、软删除 |
| **草稿管理** | `list_drafts` / `create_draft` / `update_draft` / `publish_draft` | 创建/编辑草稿，并一键将草稿发布为正式文章 |
| **分类与标签** | `list_categories` / `create_category` / `list_tags` | 查询或创建分类与标签 |
| **原生评论** | `list_comments` / `reply_comment` / `moderate_comment` / `delete_comment` | 筛选评论、以博主身份回复、审核/置顶/标垃圾、删除 |
| **历史版本** | `list_revisions` / `restore_revision` | 查看文章/草稿历史版本并一键恢复 |
| **AI 辅助** | `polish_article` | 调用站点已配置的 AI 模型进行润色/摘要/纠错/翻译 |
| **站点与媒体** | `list_images` / `get_site_info` / `get_analytics` / `trigger_isr` | 查看图床、站点与主题插件概览、访客统计与手动触发全站 ISR |

同时暴露站点只读 Resources（文章列表、站点元信息、活跃主题与插件）及常用写作 Prompts（技术博客润色、周报整理、摘要生成）。
