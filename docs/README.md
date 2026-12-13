---
home: true
icon: home
index: false
heroText: VanBlog v1.0
heroImage: /merge.png
tagline: AI 时代的简洁实用优雅个人博客 · 单容器 SQLite · 原生评论 · 主题/插件 · MCP Server
actions:
  - text: 💡 快速上手
    link: /guide/get-started.html
    type: primary

  - text: 🎉 v1.0.0 重磅更新
    link: /changelog.html
    type: secondary

  - text: 🤖 AI & MCP 指南
    link: /features/ai-mcp.html
    type: secondary

  - text: ⚡ 官方 Agent Skill
    link: /features/agent-skill.html
    type: secondary

  - text: ✈️ 在线 Demo
    link: https://blog-demo.mereith.com
    type: secondary

features:
  - title: 单容器 SQLite / MongoDB 双引擎
    icon: database
    details: 内置 Drizzle ORM 与嵌入式 SQLite，一行 Docker 命令零外部数据库开箱部署；同时 100% 兼容既有 MongoDB 自动无缝升级并提供一键迁移工具

  - title: AI 润色 · MCP Server · 官方 Agent Skill
    icon: robot
    details: 编辑器内置 AI 润色抽屉；原生 /api/mcp（23 工具）直连 Claude/Cursor；随附官方 Agent Skill（npx skills add Mereithhh/vanblog）实现 AI 一键部署运维排障

  - title: 主题系统与自由定制
    icon: palette
    details: 默认 100% 保留经典优雅 UI；内置 4 套主题、支持在线编辑 CSS/Head/Script 与代码高亮配色，并支持自定义主题与外部前端渲染器

  - title: 插件系统与自动化
    icon: plug
    details: 内置 SEO JSON-LD、定时自动备份、多渠道 Webhook 通知、阅读时长与外链增强 5 个官方插件，支持 vm 沙箱自定义钩子插件与前台插槽

  - title: 100% 原生内置评论系统
    icon: comments
    details: 彻底取代外挂 Waline 子进程（告别 iframe），支持嵌套回复、防刷赞、文章表情反应、先审后发、SMTP 邮件通知，并自动无损迁移旧版 Waline 评论

  - title: 增强图床与原生 S3/R2 存储
    icon: image
    details: 支持本地存储、零依赖原生 S3 兼容对象存储（R2 / S3 / MinIO / OSS）与 PicGo，内置 Sharp WebP/AVIF 压缩、中文水印与孤立图片一键清理

  - title: 极致性能 · 镜像瘦身 24%
    icon: bolt
    details: Next.js 14 SSG + 秒级增量静态渲染（ISR），Lighthouse 近满分；多阶段 Alpine 构建，amd64 仅 171 MiB（arm64 169 MiB）

  - title: 现代编辑器 · 历史版本 · 模板
    icon: pen-nib
    details: ByteMD 编辑器支持公式/Mermaid/剪贴板传图，新增文章历史版本快照恢复、文章模板管理、全站 Markdown ZIP 一键导出与快捷分享栏

  - title: 优雅响应式 · 全自动 HTTPS
    icon: rocket
    details: 前后台全响应式与自动暗黑模式，Caddy 全自动按需申请与续期 HTTPS 证书，支持 AMD64 / ARM64 多架构

  - title: 安全加固 · 全栈 E2E 保障
    icon: shield-halved
    details: 协作者细粒度权限、后台防缓存、加密文章与日志 XSS 全面加固，集成无头浏览器 Playwright 全栈端到端自动化测试

copyright: false
footer: GPL-3.0 协议 | Copyright © 2022-present Mereith
---
