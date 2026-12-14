# VanBlog · AI-Native Blog

VanBlog 是开源、自托管的 AI 时代的新博客。选中一段话，逐行对比 AI 的改稿。打开内置的 VanBlog Agent，问「哪些旧文还没打标签？」让它先列出建议，确认后再修改。你也可以让它整理草稿、管理评论。

- **写作**　用 Markdown 或富文本写作，预览代码、图片和公式。选择在线模型或本地 Ollama。没有配置模型也能正常写作、发布。
- **管理**　内置助手默认先确认再修改。通过 MCP 接入 Codex 或 Claude Code 后，也可以从代码仓库把更新说明存为博客草稿。外部客户端需要单独设置审批。
- **发布**　选一套主题，或继续使用自己的前端。公开文章提供 RSS 订阅、Markdown 正文和供 AI 工具查阅的目录。

[中文安装指南](https://vanblog.mereith.com/guide/get-started) · [试试 VanBlog Agent](https://vanblog.mereith.com/features/ai-mcp) · [演示站](https://blog-demo.mereith.com/) · [更新与备份](https://vanblog.mereith.com/guide/update) · [常见问题](https://vanblog.mereith.com/faq)

## Run VanBlog on your server

VanBlog is an open-source AI-native blog and headless CMS. Compare AI edits in the editor. Ask VanBlog Agent to find popular posts, draft a follow-up or moderate comments. The built-in agent asks before making changes by default. You can use a hosted model, run Ollama locally or write without connecting a model.

New sites can run in one container with SQLite. Mount persistent storage before publishing. Existing MongoDB installations can keep their database. Back up your data before upgrading.

```sh
docker pull mereith/van-blog:latest
```

[Installation and storage](https://vanblog.mereith.com/en/guide/get-started) · [Agent setup and MCP](https://vanblog.mereith.com/en/features/ai-mcp) · [Updates](https://vanblog.mereith.com/en/guide/update) · [Releases](https://github.com/Mereithhh/vanblog/releases) · [Source code](https://github.com/Mereithhh/vanblog)
