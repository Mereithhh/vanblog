---
title: 让读者和 AI 工具找到文章
description: 给读者提供订阅链接，让搜索工具读取公开文章，选择允许哪些爬虫访问。
---

## 订阅新文章

把 `/feed.xml` 加在博客域名后面，就是 RSS 订阅地址。读者也可以使用 Atom（`/atom.xml`）或 JSON Feed（`/feed.json`）。有新文章时，订阅软件就能看到。

## 直接读取公开文章

给公开文章的网址加上 `.md`，例如 `/post/early-walk.md`，就能获取包含标题等信息的 Markdown 正文。程序也可以发送 `Accept: text/markdown` 请求头。

`/llms.txt` 列出公开文章，`/llms-full.txt` 提供正文。加密和隐藏文章不列入这些索引。有了索引，搜索工具更容易读到文章，但不能保证一定被收录或引用。

## 在浏览器里使用 AI 工具

支持 WebMCP 的浏览器可以让 AI 助手搜索文章、读取当前文章、切换主题。后台工具沿用你的登录权限。想从其他客户端操作博客，见[连接 AI 助手](./ai-mcp.md)。

### 开发者可用的工具

- **前台浏览器工具**：`search_posts`、`get_current_post_markdown`、`list_categories_and_tags`、`switch_site_locale`、`toggle_theme_mode`、`post_comment`。
- **后台浏览器工具**（复用登录态）：`create_or_update_draft`、`publish_article`、`moderate_pending_comments`、`switch_theme`、`toggle_plugin`、`trigger_backup`。
- 后台「系统设置 → AI 助手 & MCP」页提供实时 WebMCP 运行态与工具清单卡片。

## 设置搜索引擎能读到的信息

文章页面包含一份给搜索引擎看的标题、作者和发布时间等信息，格式叫 JSON-LD。文章有 `## FAQ` 问答段落时，也会尝试提取问题和答案。

后台可以设置 `/robots.txt`，告诉爬虫可以读取哪些内容。可选允许访问、仅允许搜索类爬虫或拒绝 AI 爬虫。爬虫是否遵守这些规则由对方决定，私密文章请设置密码。
