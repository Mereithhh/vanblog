---
title: 用 VanBlog Agent 写作和管理博客
description: 在 VanBlog 里对照 AI 改稿，找出热门旧文，把续篇提纲存为草稿。了解助手何时需要确认，怎样接入自己的 AI 工具。
icon: robot
order: 1
---

VanBlog 是一个可以自己部署的 **AI-Native Blog**。在编辑器里，你可以直接让 AI 修改选中的文字。打开内置的 VanBlog Agent，还能让它查询博客里的文章、访问统计和评论，并把讨论结果存为草稿。

## 试着从一篇热门文章写起

1. 打开「VanBlog Agent」，问「阅读量最高的三篇文章是哪几篇？列出标题和链接」。
2. 选中其中一篇，接着问「读一下第二篇，找出文中提到了但没展开的三个问题」。
3. 挑一个问题，说「用第一个问题当标题，写一份提纲，存为草稿，先不要发布」。确认它准备保存的内容，再打开草稿补上你自己的经历。

## 第一次使用

打开「系统设置」里的 AI 助手设置，选择 DeepSeek、OpenAI、Anthropic、OpenRouter 或 Ollama，按所选服务填写模型、地址和密钥。点「测试连接」，成功后保存。你提交给 AI 的内容会发给所选模型。公开演示站可以看界面，不能调用模型。

## 边写边问

先保存文章，再按 `⌘J` 或 `Ctrl+J`，就能在正文旁边提问。比如「帮我想三个标题，保留清晨散步的感觉」。可以拖动中间的分隔线调整宽度。手机上对话从底部展开。侧栏助手能按文章编号查阅已保存的版本，不能看到仅留在浏览器的修改。

想改一段话，选中它，在浮动工具栏里点「润色」「精简」或「译英文」。对照原文看完建议，点应用才会替换。需要撤回时可以打开历史版本。

![在编辑器旁边讨论一篇游记的标题](/assets/v2/agent-split-editor-light.webp)

## 在全屏里整理博客

在后台侧栏打开「VanBlog Agent」，或把刚才的对话切到全屏。切换后可以接着聊。试着问「哪些文章还没加标签？先给我看建议」，或者「把待审核的评论列出来」。

![在全屏窗口中查看对话](/assets/v2/agent-fullscreen-light.webp)

查询通常会直接执行。默认情况下，助手在发布、删除或修改设置前会停下来，列出要做的改动。核对文章和操作内容后，可以批准或拒绝。启用自动执行会跳过这一步。

## 接入自己的工具

MCP 是 AI 助手调用其他工具的一种方式。例如，想让助手也能查自己的知识库，可以在设置中添加支持 Streamable HTTP 的 MCP 服务。输入地址和认证信息，点「测试并发现工具」，核对清单后保存。只想查资料时可以设为只读。

## 从外部 AI 工具管理 VanBlog

把 Codex、Claude Code 等客户端接到 VanBlog 的 `/api/mcp` 接口，就可以在代码仓库里说「把这次改动写成给用户看的更新说明，存到博客草稿箱」。

外部客户端使用 API 令牌的权限，可以直接修改博客。内置助手的确认步骤只适用于后台会话。要限制外部工具的操作，请在对应客户端设置审批。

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

### 3. 可用工具（当前版本共 50 个）

| 类别 | 工具名 | 说明 |
| --- | --- | --- |
| **文章与草稿** | `list_articles` / `get_article` / `create_article` / `update_article` / `delete_article` / `list_drafts` / `get_draft` / `create_draft` / `update_draft` / `publish_draft` | 列表检索、读取、发布、更新（自动存历史版本 + 触发 ISR）、草稿管理与软删除 |
| **分类与标签** | `list_categories` / `create_category` / `update_category` / `delete_category` / `list_tags` / `rename_tag` | 查询、创建、重命名、合并标签与分类治理 |
| **评论与反垃圾** | `list_comments` / `reply_comment` / `moderate_comment` / `delete_comment` / `get_comment_settings` / `update_comment_settings` | 筛选评论、博主回复、审核/置顶/删除、查看和修改违禁词等评论配置 |
| **站点设置** | `get_site_info` / `update_site_info` / `get_menus` / `update_menus` / `list_friend_links` / `upsert_friend_link` / `delete_friend_link` / `list_socials` / `upsert_social` / `delete_social` / `get_about` / `update_about` / `list_custom_pages` / `upsert_custom_page` / `delete_custom_page` / `get_layout_config` / `update_layout_config` | 读写站点元数据、多级导航菜单、友链、社交链接、关于页、自定义页面与自定义 CSS/JS/Head |
| **主题与插件** | `list_themes` / `activate_theme` / `update_theme_config` / `list_plugins` / `update_plugin` | 切换前台主题、调整主题样式/参数、启停与配置内置/自定义插件 |
| **深度数据分析** | `get_analytics`（`all` / `overview` / `viewer` / `article` / `health`） | 访客 PV/UV 趋势、热门阅读榜、分类/标签分布、无标签与大小写重复标签体检、评论状态统计 |
| **版本、图床与运维** | `list_revisions` / `restore_revision` / `list_images` / `polish_article` / `trigger_isr` | 历史版本回滚、图床查询、AI 润色与全站 ISR 刷新 |

还提供只读资料（文章列表、站点元信息、活跃主题与插件）及常用写作 Prompts（技术博客润色、周报整理、摘要生成）。
