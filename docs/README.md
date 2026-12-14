---
home: true
icon: home
index: false
heroText: VanBlog
heroImage: /assets/v2/agent-split-editor-light.webp
tagline: 一个开源的个人博客，运行在你自己的服务器上。 写文章、放照片、回评论。想听听修改建议时，再接入自己常用的 AI。
actions:
  - text: 💡 快速上手
    link: /guide/get-started.html
    type: primary

  - text: 用 AI 帮忙写作
    link: /features/ai-mcp.html
    type: secondary

  - text: 检查版本更新
    link: /guide/update.html
    type: secondary

  - text: 🎨 官方主题市场 (12)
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
  - title: 写文章，随时看排版
    icon: keyboard
    details: 用工具栏或 Markdown 写作，预览代码、流程图和表格。

  - title: 边写边问 AI
    icon: robot
    details: 接入常用的 AI，选中段落看修改建议，再决定要不要采用。

  - title: 在后台检查更新
    icon: cloud-arrow-up
    details: 支持直接安装时，先保存草稿再更新。需要换 Docker 镜像时会有提示。

  - title: 选一个喜欢的主题
    icon: palette
    details: 12 套主题可预览浅色和深色效果，升级会保留你选的主题。

  - title: 管理图片和评论
    icon: comments
    details: 按名称找图片，审核和回复读者留言。

  - title: 自己保管数据
    icon: database
    details: 新站可用 SQLite，老站可以继续用 MongoDB。文章可导出为 Markdown。

copyright: false
footer: GPL-3.0 | Copyright © 2022-present Mereith
---

## 从第一篇文章开始

1. [体验后台](https://blog-demo.mereith.com/admin/user/login)。账号和密码都是 `demo`。演示站限制保存和模型调用，请别填私人信息。
2. [搭建自己的博客](https://vanblog.mereith.com/guide/get-started)。新站用一个 Docker 容器就能运行，文章存放在服务器上的 SQLite 文件里。已有的 MongoDB 站点可以沿用原数据库。
3. [挑一套主题](https://vanblog.mereith.com/marketplace/themes)。12 套主题都能预览浅色和深色效果。更新软件会保留你选的主题。

## 近期变化

**[v2.6.0](https://github.com/Mereithhh/vanblog/releases/tag/v2.6.0)** 把 `more` 放回了工具栏。点一下，首页摘要就停在光标这里。选中文字可以加带标题的提示框。想把照片用在另一篇文章里？点「复制图片」再粘贴就好。

长文可以按目录跳转，边写边看预览。文章发布后，读者也能看图注、放大照片。后台会提醒你有新版本，编辑器底部可以直接反馈问题。[看一篇游记怎么排版](https://vanblog.mereith.com/blog/vanblog-2-6) · [更新指南](https://vanblog.mereith.com/guide/update)

## 实际界面

### 写文章，看看读者会看到什么

| 写作时的分栏预览 | 读者看到的文章页 |
| --- | --- |
| ![左侧写 Markdown，右侧预览摘要、提示框和代码](/assets/v2/admin-editor-light.webp) | ![同一篇文章发布后的排版和章节目录](/assets/v2/article-reader-light.webp) |

### 写到一半，请 AI 帮个忙

| 在大窗口里整理选题 | 边写边问，拖动分隔线就能调宽 |
| --- | --- |
| ![全屏对话](/assets/v2/agent-fullscreen-light.webp) | ![写作时在侧栏提问](/assets/v2/agent-split-editor-light.webp) |

### 日常管理

| 访问统计（示例数据） | 检查更新 |
| --- | --- |
| ![后台概览，展示示例数据](/assets/v2/admin-dashboard-light.webp) | ![从设置检查更新和选择下载线路](/assets/v2/admin-ota-update-light.webp) |

### 主题预览（[浏览全部 12 套](https://vanblog.mereith.com/marketplace/themes)）

| Studio，适合个人博客 | Research Folio，整理项目和研究笔记 |
| --- | --- |
| ![Studio 主题](/assets/themes/vanblog-v2-light.webp) | ![Research Folio 主题](/assets/themes/research-folio-light.webp) |

| Atelier Bento，用卡片展示作品 | Terminal Cyber，按时间排列技术笔记 |
| --- | --- |
| ![Atelier Bento 主题](/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber 主题](/assets/themes/terminal-cyber-dark.webp) |
