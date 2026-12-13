<p align="center">
  <a href="README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <img src="/img/logo.svg" alt="VanBlog" style="width: 180px" />
</p>

<h1 align="center">VanBlog v2.0</h1>

<p align="center">
  <strong>面向 AI 时代的轻量、全栈、零依赖个人博客引擎</strong><br/>
  Vite 6 + React 19 新后台 · 双模式 AI 编辑器（CodeMirror 6 ↔ TipTap）· 浏览器 WebMCP + 服务端 MCP · 全栈 SEO &amp; GEO · 11 套官方主题 · 12 款插件 · 单容器 SQLite
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml/badge.svg" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL%20v3-yellow.svg" alt="GPL v3" /></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com"><strong>📖 全新中文官网</strong></a> ·
  <a href="https://vanblog.mereith.com/en/"><strong>🌍 English Docs</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/themes"><strong>🎨 主题市场 (11)</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/plugins"><strong>🧩 插件市场 (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ 在线演示站 (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/features/agent-skill"><strong>⚡ 官方 Agent Skill</strong></a>
</p>

> [!IMPORTANT]
> **🚀 VanBlog `v2.0.0` 正式发布：彻底告别 Ant Design Pro & VuePress 2，全面拥抱 AI-Native 时代！**
>
> - **全新 Vite 6 + React 19 现代管理后台**：彻底移除 Umi 3 / React 17 / AntD 4 / Monaco，采用 Linear 极简工程风 + Bento 生态状态卡、`⌘K` 全局命令面板、Recharts、亮暗模式、三语（`zh-CN / en / zh-TW`）与防缓存自动刷新，100% 保留全部既有 `/api/admin/*` 能力。
> - **AI-Native 双模式编辑器 + 100% E2E 覆盖**：**源码模式（CodeMirror 6）↔ 富文本块级模式（TipTap）** 一键无损互切；内置 `/` Slash 命令、划词浮动 Inline AI + 逐行 Diff 对比回滚、右侧实时 SEO & GEO 体检面板、KaTeX / Mermaid / 汇编高亮与软换行。
> - **浏览器原生 WebMCP + 服务端 MCP Server**：兼容 W3C/Chrome WebMCP（`document.modelContext` + 评论表单 `<form toolname="post_comment">`），前后台共暴露 12 个原生浏览器工具；叠加 23 个服务端 `/api/mcp` 工具与官方 Agent Skill（`npx skills add Mereithhh/vanblog`）。
> - **全栈 SEO & GEO**：自动输出 `/llms.txt` 与 `/llms-full.txt`、支持 `/post/:slug.md` 与 `Accept: text/markdown` 内容协商、首屏 SSR 完整 JSON-LD（含 `FAQPage`）、`/feed.json` 与后台 AI 爬虫 `robots.txt` 分组策略预设。
> - **前台新美学（老站零破坏）**：全新安装默认启用官方旗舰主题 `vanblog-v2`（共 11 套原创多语言主题，作者均为 `Mereith`），已有老站升级后 **100% 保持原激活主题（默认 `default` 经典样式）像素级不变**。

## 预览图

### v2.0.0 实拍

| v2.0 现代工作台仪表盘（Vite + React 19） | AI-Native 双模式编辑器 + 实时 SEO/GEO 体检 |
| --- | --- |
| ![v2.0 仪表盘](/img/v2/v2-admin-dashboard.png) | ![v2.0 双模式编辑器](/img/v2/v2-admin-editor.png) |

| 全新官方旗舰主题 `vanblog-v2`（新站默认） | 官方主题市场（11 套原创多语言主题） |
| --- | --- |
| ![v2.0 前台主题](/img/v2/v2-storefront-studio.png) | ![v2.0 主题市场](/img/v2/v2-admin-themes.png) |

## ✨ 为什么选择 VanBlog v1.0？

| 模块 | 核心亮点 |
| --- | --- |
| **💾 双引擎 ORM** | 内置 Drizzle ORM + **嵌入式 SQLite**，一行 `docker run` 30 秒建站；100% 兼容既有 MongoDB 自动探测升级，附带 `migrate.js` 一键迁移工具。 |
| **🤖 AI 润色 & MCP** | 编辑器内置 **AI Agent 文章润色**（OpenAI / DeepSeek / Claude / Ollama）；内置标准 **MCP Server (`/api/mcp`)**，让 Claude Code / Cursor / Antigravity 直接读写与发布博客。 |
| **💬 原生内置评论** | 100% 原生替代外挂 Waline（告别 iframe 与额外进程）：嵌套回复、防 XSS、文章表情反应、防刷赞去重、先审后发、SMTP 邮件/Webhook 通知，启动时自动无损迁移历史 Waline 评论。 |
| **🎨 官方主题市场 (10)** | 默认 `default` 主题 100% 保留经典优雅 UI；提供 10 套原创多语言亮/暗主题（致敬 Hexo 与 [open-design](https://github.com/nexu-io/open-design)），后台直连 `vanblog.mereith.com/marketplace/themes.json` 持续更新。 |
| **🔌 官方插件市场 (12)** | 内置 12 款官方实用插件（阅读进度条、图片灯箱、阅读时长、智能导读卡片、双语公告栏、复制带版权、文末 RSS 卡片、SEO JSON-LD、IndexNow 推送、定时自动备份、Webhook、外链增强）与沙箱自定义插件。 |
| **🌍 全站多语言 i18n** | 默认简体中文，支持 `简 / EN / 繁` 一键切换，覆盖前台博客、原生评论、管理后台、主题/插件与双语官网。 |
| **🖼️ 图床全面升级** | 支持本地存储、**零依赖原生 S3 兼容存储**（Cloudflare R2 / AWS S3 / MinIO / 阿里云 OSS）与 PicGo；Sharp WebP/AVIF 压缩、中文水印、关键词检索、未引用图片一键清理、外链转存。 |
| **⚡ 极致性能与安全** | Next.js 14 SSG + 秒级增量渲染（ISR）、全自动按需 HTTPS、Lighthouse 近满分、镜像瘦身 24%（171 MiB）；内置全栈无头浏览器 Playwright E2E 回归测试。 |
| **✍️ 完整写作生态** | ByteMD 编辑器（公式 / Mermaid / 汇编高亮 / 剪贴板传图）、**历史版本快照与一键恢复**、**文章模板**、一键导出全站 Markdown ZIP、快捷分享栏、自定义 `robots.txt`、简/繁/英国际化。 |

## 🤖 AI 文章润色 & MCP Server（让 AI Agent 直接管理你的博客）

### 1. 编辑器内置 AI Agent 润色
在后台 **系统设置 → AI 助手 & MCP** 中配置任意 OpenAI 兼容接口（OpenAI、DeepSeek、Claude Proxy、本地 Ollama 等），即可在编辑器顶部一键唤起「AI 润色」抽屉：
- 支持 **全文润色、语法错别字纠错、扩写、精简、生成摘要、推荐标签、标题建议、中英互译与自定义 Prompt**；
- 替换正文前 **自动存入历史版本快照**，随时一键回滚。

### 2. 原生 MCP Server（`/api/mcp`）
VanBlog 内置标准 **Model Context Protocol（Streamable HTTP JSON-RPC 2.0）** 服务端，在后台 **站点管理 → Token 管理** 创建 API Token 后，即可接入 Claude Code、Cursor、Antigravity 等任意支持 MCP 的客户端：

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

开箱暴露 **23 个 MCP 工具**、站点资源与写作提示词：文章增删改查、草稿创建与发布、分类/标签管理、评论审核与博主回复、图床查询、历史版本查看与恢复、AI 润色调用、流量统计与手动触发 ISR。详见 [AI 润色与 MCP Server 文档](https://vanblog.mereith.com/features/ai-mcp.html)。

### 3. 官方 VanBlog Agent Skill（部署 · 迁移 · 运维排障全托管）
仓库原生内置标准 **Agent Skill（[`skills/vanblog-ops`](skills/vanblog-ops/SKILL.md)）**，让 Claude Code / Codex / Antigravity / Cursor / OpenClaw 一键掌握 VanBlog 的单容器 SQLite 部署、MongoDB + Waline 无损迁移、Nginx/宝塔/Cloudflare 缓存排障、Caddy HTTPS 恢复、忘记密码找回与 MCP 写作闭环：

```bash
npx skills add Mereithhh/vanblog
```

详见 [VanBlog Agent Skill 使用指南](https://vanblog.mereith.com/features/agent-skill.html)。

## 🎨 主题系统 & 🔌 插件系统

- **主题管理（`/admin/site/theme`）**：
  - 默认启用 `default` 经典主题，升级后原有站点观感零变化；
  - 内置 **默认经典 / 书卷阅读 / 极简主义 / 深海夜色** 4 套主题，可在线编辑主题 CSS、Head、Script 与代码高亮配色，或新建/导入自定义主题、配置外部前端渲染器。
  - 欢迎在 [Discussions / PR](https://github.com/Mereithhh/vanblog/issues/new/choose) 分享你的主题方案！详见 [主题系统文档](https://vanblog.mereith.com/features/theme.html)。
- **插件管理（`/admin/site/plugin`）**：
  - 内置 5 个开箱即用的官方插件：**SEO 结构化数据（JSON-LD）**、**文章阅读时长估算**、**定时自动备份**、**多渠道 Webhook 通知**、**外链安全增强**；
  - 支持在后台安装自定义插件，通过隔离 `vm` 沙箱监听文章发布/更新/评论/备份等生命周期事件，并支持前台 HTML/CSS/JS 插槽注入。详见 [插件系统文档](https://vanblog.mereith.com/features/plugin.html)。

## ⚡ 30 秒极速部署

### 方式一：单容器 SQLite 零依赖部署（推荐新用户）

无需额外安装 MongoDB，一条命令直接跑起完整博客（含全自动 HTTPS、内置评论、图床与后台）：

```bash
docker run -d --name vanblog \
  -p 80:80 -p 443:443 \
  -e EMAIL="you@example.com" \
  -e VAN_BLOG_DATABASE_DRIVER="sqlite" \
  -v $(pwd)/data/db:/app/data \
  -v $(pwd)/data/static:/app/static \
  -v $(pwd)/log:/var/log \
  mereith/van-blog:latest
```

也可使用 [docker-compose-sqlite.yml](docker-compose/docker-compose-sqlite.yml)。

### 方式二：MongoDB 老用户无缝升级 / 一键迁移至 SQLite

- **原位无缝升级**：保留原有 `docker-compose.yml` 直接拉取 `mereith/van-blog:v1.0.0`（或 `:latest`）重启即可！服务端未显式指定驱动时会自动探测现有 MongoDB，并自动将历史 Waline 评论迁移至原生内置评论系统。
- **MongoDB → SQLite 一键迁移**：可使用内置 CLI 工具 `node /app/cli/migrate.js` 将原有 MongoDB 数据与旧版 Waline 评论一键导出为单个 SQLite 文件。详见 [SQLite 部署与迁移文档](https://vanblog.mereith.com/features/sqlite.html)。

### 方式三：一键管理脚本

```bash
curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

文档站不可达时，可使用 GitHub Raw 镜像：

```bash
curl -L https://raw.githubusercontent.com/Mereithhh/vanblog/master/scripts/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

更多部署方式（宝塔面板 / 群晖 NAS / Kubernetes / 反向代理）请查看：[快速上手](https://vanblog.mereith.com/guide/get-started.html) · [反代指南](https://vanblog.mereith.com/reference/reverse-proxy.html)。

## 常见问题

> - [备份与迁移（含 MongoDB → SQLite）](https://vanblog.mereith.com/guide/backup.html)
> - [升级与回滚指南](https://vanblog.mereith.com/guide/update.html)
> - [原生内置评论与邮件通知配置](https://vanblog.mereith.com/features/comment.html)
> - [反代与缓存绕过配置（Nginx / 宝塔 / Cloudflare）](https://vanblog.mereith.com/reference/reverse-proxy.html)
> - [更多常见问题 FAQ](https://vanblog.mereith.com/faq/)

## 谁在使用

以下站点均经 2026-12 实测可正常访问。欢迎提 [样例提交 Issue](https://github.com/Mereithhh/vanblog/issues/new/choose) 把你的博客加进来！

- [Mereith's Blog](https://www.mereith.com)
- [oldmoon](https://www.oldmoon.top/)
- [SnailBlog](https://blog.mldd521.com)
- [我本无罪的博客](https://blog.rnaan.com/)
- [青菜的杂货铺](https://211222.xyz)
- [花菜的博客](https://blog.huacai.one)
- [没想好的个人博客](https://blog.shizhuoran.top/)
- [Zelda110's Blog](https://blog.zelda-110.link/)
- [周得水的小木屋 (极域)](https://zhoudeshui.top/)
- [落花博客](https://blog.brightweb.top)

## 交流群与反馈

- **QQ 交流群**：[VanBlog 交流群](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)
- **问题反馈 / 需求建议**：[GitHub Issues](https://github.com/Mereithhh/vanblog/issues/new/choose)
- **开发指南**：[贡献与本地开发](https://vanblog.mereith.com/contribution.html) · [完整更新日志](CHANGELOG.md)

## 打赏与捐赠

如果觉得 VanBlog 对你有帮助，欢迎请作者喝杯咖啡！打赏时可备注名称，会陆续收录到下方列表。

<p align="center">
  <img alt="打赏-微信" src="/img/wechat.jpg" style="width: 200px;margin-right: 4px;" />
  <img alt="打赏-支付宝" src="/img/ali-pay.jpg" style="width: 200px" />
</p>

| 捐赠者 | 捐赠金额 | 捐赠日期 |
| --- | --- | --- |
| Sirit | 6.66 元 | 2022-09-01 |
| jingcheng | 100 元 | 2022-09-06 |
| mosuzi | 100 元 | 2022-09-08 |
| ym679 | 20 元 | 2022-09-08 |
| wangcw | 100 元 | 2022-09-13 |
| ziva | 8.80 元 | 2022-09-15 |
| Velen | 50 元 | 2022-09-18 |
| pcz | 50 元 | 2022-10-19 |
| fanyang | 100 元 | 2025-06-12 |

## Star 趋势图

[![Star History Chart](https://api.star-history.com/svg?repos=Mereithhh/vanblog&type=Date)](https://star-history.com/#Mereithhh/vanblog&Date)

## Lighthouse

<p align="center">
  <img src="/img/lighthouse.png" alt="Lighthouse" style="width: 400px" />
</p>
