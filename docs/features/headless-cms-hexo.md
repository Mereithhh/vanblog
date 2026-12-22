---
title: Theme Engine v2、Headless CMS 与 Hexo 桥接
description: 15 种页头与 7 种首页布局、.vbtheme.json 导入导出、官方主题开发 Skill、纯 Headless CMS 模式与 @vanblog/hexo-bridge 完整指南。
---

# Theme Engine v2、Headless CMS 与 Hexo 桥接

## 1. 选择首页和页头

在后台「主题管理」中可以切换 15 套主题。新站默认使用 Studio，老站升级会保留当前主题和改过的 CSS。开发主题时，`manifest.layout.shell` 决定首页布局，`manifest.layout.header` 决定首页和文章页的导航样式。

| 首页布局 | 内置主题及对应页头 |
| --- | --- |
| `studio` | vanblog-v2 (`studio`) |
| `motion` | paper-harbor (`harbor`), film-arc (`arc`), vinyl-room (`vinyl`), star-atlas (`orbit`), pixel-transit (`metro`), airmail (`letters`) |
| `next-rail` | next-scholar (`sidebar`), editorial-serif (`folio`) |
| `cactus` | terminal-cyber (`terminal`), minimal-mono (`line`) |
| `bento` | atelier-bento (`workshop`), swiss-brutalist (`poster`) |
| `gallery` | photo-journal (`gallery`) |
| `academic` | research-folio (`academic`) |

升级后仍支持`classic`、`fluid` 布局及 `glacier`、`glass`、`tide` 页头。

### 动态主题

`motion` 布局根据页头选择对应的场景。将 `config.motion` 设为 `false` 可关闭动画，保留文章选择功能。读者的系统动效偏好始终生效。

### 学术主页

选择「学术主页」后，编辑主题即可填写所属机构、简历地址和学术主页链接。姓名、头像和简介取自站点已有的作者信息。论文和项目按文章分类匹配，多个分类用逗号分开。例如在论文分类中填入「论文,会议论文」，这两个分类的文章都会列在论文区。每一页中其余文章归入研究笔记，空栏目自动隐藏。切换主题会保留原文章、链接和分页。

### `.vbtheme.json` 主题包一键导入与导出

在后台 **主题管理（`/admin/site/theme`）**：
- 点击任意主题的 **导出** 按钮即可下载标准 `.vbtheme.json`（也可调用 `GET /api/admin/theme/:themeId/export`）；
- 点击右上角 **导入主题** 即可粘贴 `.vbtheme.json` 或填写远程 JSON URL（`POST /api/admin/theme/import`）完成安装或更新。

---

## 2. 官方主题开发与 Hexo 迁移 Skill (`skills/vanblog-theme-dev`)

仓库内置官方 Agent Skill [`skills/vanblog-theme-dev`](https://github.com/Mereithhh/vanblog/tree/master/skills/vanblog-theme-dev)，配合运维包一起通过单条命令安装：

```bash
npx skills add Mereithhh/vanblog
```

安装后，你可以直接对 Claude Code / Codex / Antigravity 说：
- 「帮我用 `vanblog-theme-dev` 开发一个支持亮/暗和三语的极客主题，并导出 `.vbtheme.json`」
- 「参考 Hexo Butterfly / NexT / Fluid 帮我移植一套主题到 VanBlog 并校验通过」

内置校验脚本可直接离线验证任意 `.vbtheme.json` 的结构、安全性、暗色覆盖与 i18n 字段：

```bash
node skills/vanblog-theme-dev/scripts/validate-theme.mjs ./my-theme.vbtheme.json
```

---

## 3. 纯 Headless CMS 模式（只把 VanBlog 当作写作与内容后端）

如果你希望使用 **Hexo、Astro、Next.js、Hugo** 等外部静态/动态前端，仅保留 VanBlog 的现代双模式 AI 编辑器、图床、分类标签、MCP Server 与后台管理：

### 开启方式
1. **管理后台开关**：进入 **系统设置 → Headless CMS & Hexo（`/admin/site/setting?tab=cms`）**，开启「Headless CMS 模式」，按需填写外部前端地址、Webhook URL 与 Secret，并点击「测试 Webhook」。
2. **环境变量强制开启**：在 Docker 中配置 `VAN_BLOG_CMS_ONLY=true`（同时会自动跳过内置 Next.js ISR 刷新以节省资源）。

开启后：
- 根路径 `/` 会展示简洁的 **Headless CMS 状态页**（附 `/admin`、外部前端直达链接、`/api/public/cms/export` 与 `/llms.txt` 入口）；
- 所有内容编辑、发布、删除动作都会自动向你的 Webhook URL 发送 `POST` 请求（携带 `X-VanBlog-Event: content.updated` 与可选 `X-VanBlog-Secret` / `Authorization: Bearer`）。

### 公开 Headless Content API（默认允许 CORS `*`）

| 端点 | 说明 |
| --- | --- |
| `GET /api/public/cms/manifest` | 站点元信息、分类/标签列表、公开文章总数、Schema 版本与最新更新时间戳 |
| `GET /api/public/cms/export` | 全量公开文章（含完整 Markdown 正文、分类、标签、pathname、时间）与关于页；**严格过滤加密与隐藏文章** |

---

## 4. 官方 Hexo 桥接工具（`@vanblog/hexo-bridge`）

仓库 `packages/hexo-bridge` 提供**零外部依赖**的 Node.js CLI，让任意原生 Hexo 站点（**Fluid、NexT、Butterfly、Volantis、Cactus** 等）直接消费 VanBlog 的内容与更新事件：

```bash
# 1. 从 VanBlog 拉取公开文章为标准 Hexo Front Matter Markdown (source/_posts/vb-*.md)
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs pull \
  --vanblog https://your-vanblog.com \
  --hexo-dir ./my-hexo-blog

# 2. 拉取并执行 hexo generate 生成静态站
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs build \
  --vanblog https://your-vanblog.com \
  --hexo-dir ./my-hexo-blog

# 3. 常驻模式：监听 VanBlog Rebuild Webhook 自动拉取 + hexo generate，并直接托管 public/
node packages/hexo-bridge/bin/vanblog-hexo-bridge.mjs serve \
  --vanblog https://your-vanblog.com \
  --hexo-dir ./my-hexo-blog \
  --port 4321 \
  --secret your-webhook-secret
```

在 VanBlog 后台 **Headless CMS & Hexo** 中将 Webhook URL 填为 `http://<hexo-bridge-host>:4321/webhook` 并填入相同的 Secret，即可实现「**在 VanBlog 后台用 AI 编辑器点击发布 → 秒级自动触发 Hexo 重建并上线**」的完整工作流。
