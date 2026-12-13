---
title: AI 润色与 MCP Server
icon: robot
order: 1
---

VanBlog `v1.0.0` 原生拥抱 AI 时代：既在编辑器内置了 **AI Agent 文章润色抽屉**，也内置了标准 **MCP Server（`/api/mcp`）**，让 Claude Code、Cursor、Antigravity 等 AI Agent 直接操作管理博客、写作与发布文章。

<!-- more -->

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
