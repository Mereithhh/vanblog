---
title: 主题系统与主题扩展
icon: palette
order: 2
---

新站默认用 Studio。想换回带侧栏的经典布局，在「主题管理」选择「VanBlog 经典主题」。已有博客升级会保留你选的主题。

## 挑选主题

[浏览全部主题](/marketplace/themes)，在预览里对比深浅色效果。选好后，打开后台「主题管理」（`/admin/site/theme`），找到同名主题并启用。

- 写长文可以试试「书卷阅读」，喜欢按时间查看文章可以试试「终端极客」。
- 想在首页放论文、项目和研究笔记，可以选择「学术主页」。

## 在线编辑主题代码

点击任意主题的 **「编辑」** 按钮，可直接在线调整并即时生效：

- **样式配置**：代码高亮主题、正文排版居中开关、自定义配色变量；
- **自定义 CSS**：直接编写或覆盖前台主题样式，支持明暗模式选择器；
- **自定义 Head / Script**：按主题隔离注入字体链接、第三方样式或交互脚本；
- **外部前端渲染器 URL**：支持将自定义 Next.js / Astro / Nuxt 前端挂载为 VanBlog 外部渲染主题，复用 VanBlog 完整的后台、图床、评论与 API。

## 创建与分享主题

1. 在后台「主题管理」点击 **「新建自定义主题」**，填写主题名称、作者、版本号、描述与 CSS/Head/Script 代码并启用；
2. 欢迎将你创作的主题配置（JSON / CSS）发布到 [GitHub Discussions / Issues](https://github.com/Mereithhh/vanblog/issues/new/choose) 分享给社区，也可以在[主题市场](/marketplace/themes)了解投稿方法。
