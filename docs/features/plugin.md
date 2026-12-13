---
title: 插件系统
icon: plug
order: 3
---

VanBlog `v1.0.0` 引入原生 **插件系统（Plugin System）**，支持声明式开关官方内置插件，也支持通过隔离 `vm` 沙箱编写与安装自定义生命周期钩子插件与前台插槽。

<!-- more -->

## 官方内置插件

![插件管理界面](../assets/v1/v1-admin-plugin.png)

进入后台 **站点管理 → 插件管理（`/admin/site/plugin`）** 即可一键启停与可视化配置：

| 插件 ID | 名称 | 核心能力 |
| --- | --- | --- |
| `seo-jsonld` | **SEO 结构化数据** | 自动为文章与站点生成 `BlogPosting` / `WebSite` JSON-LD 元数据，提升搜索引擎富摘要表现 |
| `reading-time` | **阅读时长估算** | 根据中英文字数自动估算阅读耗时并在文章元信息中呈现 |
| `auto-backup` | **定时自动备份** | 按 Cron / 周期定时生成全站数据备份（含文章、草稿、评论与配置），支持设置保留份数 |
| `webhook-notifier` | **多渠道 Webhook 通知** | 文章发布、新评论等事件自动推送至飞书、钉钉、企业微信、Slack、Telegram 或自定义 HTTP Webhook |
| `external-links` | **外链安全增强** | 自动为文章正文中外部链接补充 `target="_blank"` 与 `rel="noopener noreferrer"` |

## 自定义插件开发（沙箱钩子 + 前台插槽）

在后台点击 **「安装自定义插件」**，支持配置：

- **生命周期事件钩子（Hooks）**：监听 `article.created`、`article.updated`、`article.deleted`、`comment.created`、`backup.completed` 等事件；
- **安全隔离执行**：自定义脚本运行在独立的 Node.js `vm` 沙箱上下文并带有严格超时保护，不污染主进程；
- **前台插槽（Frontend Slots）**：可向 `head`、`footer`、`article-bottom` 等区域注入轻量组件或小挂件（如公告条、统计脚本、音乐播放器等）。

欢迎向社区分享你的插件配方！
