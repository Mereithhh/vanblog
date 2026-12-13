<p align="center">
  <a href="README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <img src="/img/logo.svg" alt="VanBlog" style="width: 180px" />
</p>

<h1 align="center">VanBlog v2.1</h1>

<p align="center">
  <strong>面向 AI 时代的轻量、全栈、零依赖个人博客引擎与 Headless CMS</strong><br/>
  Vite 6 + React 19 新后台 · 双模式 AI 编辑器 · 6 套独立主题骨架 · 纯 Headless CMS + Hexo 桥接 · 浏览器 WebMCP + 服务端 MCP · 全栈 GEO · 单容器 SQLite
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
> **🚀 VanBlog `v2.1.0` 正式发布：6 大独立主题骨架引擎 · 纯 Headless CMS & Hexo 桥接 · 彻底告别硬刷新！**
>
> - **Theme Engine v2（6 套独立前台骨架 + `.vbtheme.json` 导入导出）**：告别单一骨架换色，11 套官方多语言主题分别运行于 `studio`、`fluid`（Hexo Fluid 风格）、`next-rail`（Hexo NexT 风格）、`cactus`（Hexo Cactus 风格）、`bento` 与 `classic` 6 大结构骨架；老站 `default` 100% 像素级零改动，全新站点默认启用 `vanblog-v2`。
> - **纯 Headless CMS 模式 & 官方 Hexo 桥接（`@vanblog/hexo-bridge`）**：支持只把 VanBlog 当作写作/图床/MCP 后端使用（后台一键开关或 `VAN_BLOG_CMS_ONLY=true`），开放 CORS `/api/public/cms/manifest` 与 `/api/public/cms/export`、自动 Rebuild Webhook 与零依赖 Hexo 桥接 CLI（`pull` / `build` / `serve`）。
> - **现代 Vite 6 + React 19 后台 & AI-Native 双模式编辑器**：彻底移除 Ant Design Pro & VuePress 2，支持 CodeMirror 6 ↔ TipTap 无损互切、`/` Slash 命令、划词 Inline AI + Diff 回滚、实时 GEO 体检与升级免硬刷新自愈缓存。
> - **浏览器 WebMCP + 服务端 MCP + 官方双 Agent Skill**：前后台 12 个原生 WebMCP 工具 + 23 个 `/api/mcp` 工具 + `/llms.txt` / `.md` / JSON-LD + `npx skills add Mereithhh/vanblog`（含运维排障 `vanblog-ops` 与主题开发/Hexo 迁移 `vanblog-theme-dev`）。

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

### 3. 官方双 Agent Skill（运维排障 + 主题开发与 Hexo 迁移）
仓库原生内置两套标准 Agent Skill——[`skills/vanblog-ops`](skills/vanblog-ops/SKILL.md)（部署/迁移/排障/MCP）与 [`skills/vanblog-theme-dev`](skills/vanblog-theme-dev/SKILL.md)（Theme Engine v2 主题开发、Hexo 主题移植与离线校验），一行命令全部安装：

```bash
npx skills add Mereithhh/vanblog
```

详见 [Agent Skill 指南](https://vanblog.mereith.com/features/agent-skill) 与 [Theme Engine v2 / Headless CMS / Hexo 桥接指南](https://vanblog.mereith.com/features/headless-cms-hexo)。

## 🎨 Theme Engine v2、🧩 Headless CMS & 🔌 插件系统

- **主题管理（`/admin/site/theme`）**：
  - 内置 **11 套官方多语言主题 × 6 大独立布局骨架**（`studio` / `fluid` / `next-rail` / `cactus` / `bento` / `classic`），老站 `default` 升级后像素级零变化，全新站点默认启用 `vanblog-v2`；
  - 支持在线编辑 CSS/Head/Script、一键导出/导入 `.vbtheme.json` 主题包，官网主题市场提供全部 22 张亮/暗真机实拍与交互对比器。
- **纯 Headless CMS & Hexo 桥接（`/admin/site/setting?tab=cms`）**：
  - 支持把 VanBlog 纯粹当作 CMS 后端（后台一键开启或 `VAN_BLOG_CMS_ONLY=true`），提供 CORS 公开接口 `/api/public/cms/manifest` & `/api/public/cms/export`、自动 Rebuild Webhook 与零依赖 CLI `packages/hexo-bridge`（`pull` / `build` / `serve`），无缝对接任意 Hexo 主题（Fluid / NexT / Butterfly / Cactus）。
- **插件管理（`/admin/site/plugin`）**：
  - 内置 **12 款开箱即用的官方插件**（阅读进度条、图片灯箱、阅读时长、智能导读、双语公告栏、复制带版权、RSS 订阅卡片、SEO JSON-LD、IndexNow、定时备份、Webhook、外链增强），并支持隔离 `vm` 沙箱自定义插件与前台插槽注入。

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
