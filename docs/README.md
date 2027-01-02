---
home: true
icon: home
index: false
heroText: VanBlog
heroImage: /assets/v2/agent-split-editor-light.webp
tagline: AI 时代的新博客（AI-Native Blog），开源、自托管。 让 AI 和你一起改稿，也让内置的 VanBlog Agent 帮你找旧文、整理标签、管理评论。
actions:
  - text: 💡 快速上手
    link: /guide/get-started.html
    type: primary

  - text: 用 VanBlog Agent 写作和管理博客
    link: /features/ai-mcp.html
    type: secondary

  - text: 检查版本更新
    link: /guide/update.html
    type: secondary

  - text: 🎨 官方主题市场 (15)
    link: /marketplace/themes.html
    type: secondary

  - text: 🧩 官方插件市场 (12)
    link: /marketplace/plugins.html
    type: secondary

  - text: 🌍 English Docs
    link: /en/
    type: secondary

  - text: ✈️ 在线 Demo
    link: https://blog-demo.mereith.com
    type: secondary

features:
  - title: 和 AI 一起改稿
    icon: robot
    details: 精简或翻译段落，逐行对照，自己决定用哪一版。

  - title: 和 VanBlog Agent 一起管理博客
    icon: comments
    details: 查找没加标签的旧文、整理草稿、审核评论。改动前默认先确认。

  - title: 接入常用工具
    icon: plug
    details: 通过 MCP 连接 Codex 或 Claude Code，把代码改动整理成草稿。

  - title: 让 AI 工具读到公开文章
    icon: book
    details: 提供公开文章目录和 Markdown 正文，方便 AI 工具查找原文。

  - title: 写作与发布
    icon: keyboard
    details: 预览 Markdown 或富文本排版，从 15 套主题中选择一套。

  - title: 自己选择模型和部署方式
    icon: database
    details: 可以用在线模型或本地 Ollama。新站可用 SQLite，老站可以继续用 MongoDB。

copyright: false
footer: GPL-3.0 | Copyright © 2022-present Mereith
---

## VanBlog 里的 AI 能做什么？

- **一起改稿。** 选中一段话，在浮动工具栏里点「精简」或「译英文」，逐行对照后再决定是否替换。保存草稿后，按 `⌘J` 或 `Ctrl+J` 打开 [VanBlog Agent](https://vanblog.mereith.com/features/ai-mcp) 继续讨论。
- **帮你管博客。** 问「哪些文章还没加标签？」让它先列出文章、建议标签。内置助手默认会在修改文章、发布或处理评论前请你确认。
- **从熟悉的工具写到博客。** 通过 MCP 把 Codex 或 Claude Code 接到 VanBlog，让它把代码改动写成更新说明，存进草稿箱。你也可以给内置助手接入自己的知识库。
- **让 AI 工具读到公开文章。** VanBlog 提供[公开文章目录和 Markdown 正文](https://vanblog.mereith.com/features/webmcp-geo)，读者可以用支持的 AI 工具查找和阅读文章。

模型可以选 DeepSeek、OpenAI、Anthropic 或本地运行的 Ollama。你也可以直接用 Markdown 或富文本写作，随时导出文章。已有自己的网站？可以把 VanBlog 当作[内容后台](https://vanblog.mereith.com/features/headless-cms-hexo)。

## 打开就能读

VanBlog 把公开文章预先生成静态 HTML，正文、公式和代码高亮随页面一起送达。读者可以直接开始阅读，手机上也能在站点脚本下载完之前打开菜单。只有在文章里用到 Mermaid 图表时，浏览器才会加载绘图库。

## 从第一篇文章开始

1. [体验后台](https://blog-demo.mereith.com/admin/user/login)。账号和密码都是 `demo`。演示站不能发布文章或调用模型。其他访客能看到草稿，请勿填写私人信息。
2. [搭建自己的博客](https://vanblog.mereith.com/guide/get-started)。新站用一个 Docker 容器就能运行，文章存放在服务器上的 SQLite 文件里。已有的 MongoDB 站点可以沿用原数据库。
3. [挑一套主题](https://vanblog.mereith.com/marketplace/themes)。15 套主题都能预览浅色和深色效果，其中 6 套可以在首页切换文章时播放动效。更新软件会保留你选的主题。

## 近期变化

**[v2.13.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.2)** 加固 `/static` 路径规范化校验与定时备份文件权限，阻止非规范路径访问私密备份、导出包及非图片上传文件（感谢 Mironshoh Davronov）。[查看更新日志](https://vanblog.mereith.com/changelog)

**[v2.13.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.1)** 后台、VanBlog Agent 和 MCP 搜索文章或草稿标题时，可以直接输入 `C++`、`Node.js` 或 `[basics]`，标点会按原文匹配。

**[v2.8.3](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.3)** 加固在线更新解包与静态文件删除的路径校验，拦截符号链接和越权路径（[#637](https://github.com/Mereithhh/vanblog/issues/637)）。

**[v2.8.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.2)** 把官网和演示站的更新提示移到导航上方，关闭后本版不再提示。演示站登录页会说明账号和草稿的可见范围。

**[v2.8.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.1)** 让正文和代码高亮随页面一起显示，手机菜单也能提早点开。[看看弱网下的实测](https://vanblog.mereith.com/blog/vanblog-2-8-1)。

**[v2.8.0](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.0)** 可以在主题编辑器里预览文章排版、设置侧栏，也能定时把公开 GitHub 仓库里的笔记同步为草稿。

[预览主题](https://vanblog.mereith.com/marketplace/themes) · [更新指南](https://vanblog.mereith.com/guide/update)

## 实际界面

### 在侧栏和全屏之间继续同一场对话

| 在大窗口里整理选题 | 边写边问，拖动分隔线就能调宽 |
| --- | --- |
| ![全屏对话](/assets/v2/agent-fullscreen-light.webp) | ![写作时在侧栏提问](/assets/v2/agent-split-editor-light.webp) |

### 写文章，看看读者会看到什么

| 写作时的分栏预览 | 读者看到的文章页 |
| --- | --- |
| ![左侧写 Markdown，右侧预览摘要、提示框和代码](/assets/v2/admin-editor-light.webp) | ![同一篇文章发布后的排版和章节目录](/assets/v2/article-reader-light.webp) |

### 日常管理

| 访问统计（示例数据） | 检查更新 |
| --- | --- |
| ![后台概览，展示示例数据](/assets/v2/admin-dashboard-light.webp) | ![从设置检查更新和选择下载线路](/assets/v2/admin-ota-update-light.webp) |

### 主题预览（[浏览全部 15 套](https://vanblog.mereith.com/marketplace/themes)）

| Studio，适合个人博客 | Research Folio，整理项目和研究笔记 |
| --- | --- |
| ![Studio 主题](/assets/themes/vanblog-v2-light.webp) | ![Research Folio 主题](/assets/themes/research-folio-light.webp) |

| Atelier Bento，用卡片展示作品 | Terminal Cyber，按时间排列技术笔记 |
| --- | --- |
| ![Atelier Bento 主题](/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber 主题](/assets/themes/terminal-cyber-dark.webp) |
