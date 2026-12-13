---
title: Theme Engine v2、Headless CMS 与 Hexo 桥接
description: 6 套真正差异化的前台独立骨架、.vbtheme.json 导入导出、官方主题开发 Skill、纯 Headless CMS 模式与 @vanblog/hexo-bridge 完整指南。
---

# Theme Engine v2、Headless CMS 与 Hexo 桥接

VanBlog `v2.1.0` 一次性解决「主题同质化」与「只想用 VanBlog 当写文章/管图床的 CMS 后端」两大诉求，提供从**内置多骨架主题引擎**到**纯 Headless CMS + Hexo 生态桥接**的完整能力栈。

## 1. Theme Engine v2：6 套独立前台布局骨架

过去博客主题往往只是在同一套 DOM 上微调颜色和圆角。VanBlog `v2.1.0` 在 `theme.manifest.layout.shell` 层引入 **6 套结构级独立骨架**，每套骨架拥有完全不同的首页布局、卡片形态与视觉层次，同时 **100% 自动继承**原生评论、文章加密、WebMCP、GEO（`/llms.txt`/`.md`/JSON-LD）、多语言与插件插槽：

| 骨架 (`shell`) | 布局结构特征 | 对应内置主题 |
| --- | --- | --- |
| `classic` | 传统双栏 + 右侧 `AuthorCard`（老站 100% 像素级零改动） | `default` |
| `studio` | 现代杂志顶部 Hero + 精选大图置顶卡 + 2 列极简工程网格 | `vanblog-v2`（新站默认）、`nordic-calm` |
| `fluid` | 致敬 **Hexo Fluid**：沉浸式渐变大横幅 + 悬浮内容纸 + 交替左右分栏卡片 | `fluid-glass`、`midnight-ocean` |
| `next-rail` | 致敬 **Hexo NexT (Pisces/Gemini)**：左侧黑色品牌头 + 固定作者栏，右侧居中阅读列 | `next-scholar`、`editorial-serif` |
| `cactus` | 致敬 **Hexo Cactus**：纯单栏极客终端时间线（`$ whoami && ls -la ./posts`） | `terminal-cyber`、`minimal-mono` |
| `bento` | 现代 Bento 杂志网格：2 列暗色焦点卡 + 右侧信息卡片 + 3 列色条网格 | `atelier-bento`、`swiss-brutalist` |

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
