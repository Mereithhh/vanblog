<p align="center">
  <a href="README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog</h1>

<p align="center">
  <strong>AI 时代的新博客 —— 一套真正 AI-Native 的自托管博客与 Headless CMS。</strong><br/>
  全屏 + 无遮罩可拖拽分栏对话式 Agent（<code>⌘J</code>）· 50 原生工具 &amp; 外接自定义 MCP · 全栈 GEO · Ed25519 签名国内外双线一键热更新 · 12 套多骨架主题 · 单容器 SQLite。
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/Mereithhh/vanblog/release.yml?label=release" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL%20v3-yellow.svg" alt="GPL v3" /></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com"><strong>📖 中文文档</strong></a> ·
  <a href="https://vanblog.mereith.com/en/"><strong>🌍 English Docs</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/themes"><strong>🎨 主题市场 (12)</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/plugins"><strong>🧩 插件市场 (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ 在线演示站 (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/features/agent-skill"><strong>⚡ 官方 Agent Skill</strong></a> ·
  <a href="https://www.mereith.com/post/203"><strong>✍️ v2 重启手记</strong></a>
</p>

## 为什么是 AI 时代的新博客

- **内置对话式运营 Agent（全屏工作台 `/admin/agent` + 无遮罩可拖拽分栏 `⌘J`）**：配好 DeepSeek、OpenAI、Anthropic 或 Ollama 即可开箱对话。桌面端支持**并排不遮罩页面、拖拽左边缘自由调宽**（边写文章或看列表边让 Agent 干活，一键切换全屏工作台无缝继承同一会话），移动端自动切为原生底部抽屉。直连全部 **50 个原生业务工具**（写稿润色、PV/UV 与内容健康分析、站点/菜单/友链/社交/自定义页/主题/插件修改、评论治理与违禁词），并可在后台**外接任意 Streamable HTTP MCP Server 与自定义 Skills**；只读自动执行，写操作默认暂停弹审批卡逐项确认。
- **GEO 与 AI 检索原生友好**：开箱提供动态 `/llms.txt` 与 `/llms-full.txt`、`/post/:slug.md` 与 `Accept: text/markdown` 内容协商、SSR 完整 JSON-LD（`WebSite` / `BlogPosting` / `FAQPage`）、`/feed.json` 及 AI 爬虫 `robots.txt` 预设，让搜索引擎和大模型零噪声精准引用你的原创文章。
- **外部 AI / Agent 生态全链路打通**：原生暴露 `/api/mcp`（50 个工具，与内置 Agent 能力一致）与浏览器 WebMCP（12 个工具），配套 `npx skills add Mereithhh/vanblog` 官方技能包，直接交给 Claude Code、Cursor、Codex 写稿、改配置、审评论与排障。
- **Ed25519 签名国内外双线一键热更新（OTA）**：常规功能更新不再需要 SSH 重建容器——后台一键并发探测国内镜像与 GitHub Releases，Ed25519 验签 + SHA256 校验，5 秒平滑热切（Caddy/HTTPS 不中断），30 秒健康检查失败自动回滚；零软链 `NODE_PATH` 加载兼容群晖/威联通 NAS 与树莓派等边缘设备。
- **高度可定制 & 极简基本功**：约 165 MiB 单容器 + 嵌入式 SQLite（100% 兼容旧站 MongoDB），12 套三语主题运行在 7 套独立布局骨架上（支持 `.vbtheme.json` 导入导出）、12 款插件、纯 Headless CMS 模式与 `@vanblog/hexo-bridge`、CodeMirror 6 ↔ TipTap 双模式无损编辑器、原生评论与原生 S3/R2/WebP 图床。

## 从这里开始

- **先体验后台与 Agent**。打开[演示后台](https://blog-demo.mereith.com/admin/user/login)（账号密码均为 `demo`），进入 **VanBlog Agent** 全屏工作台或按 `⌘J` 体验无遮罩可拖拽分栏（公开演示站已禁用写入与外部模型调用）。
- **一分钟自托管**。按[部署指南](https://vanblog.mereith.com/guide/get-started)启动单容器，打开 `/admin` 创建管理员。新站默认嵌入式 SQLite，老站 MongoDB 无缝升级，后续小版本直接在后台一键热更新。
- **挑一套布局或当 Headless CMS**。技术笔记可选 Terminal、学术主页可选 Research Folio、长文阅读可选 Editorial；已有 Hexo 站点可直接用 [Hexo 桥接工具](https://vanblog.mereith.com/features/headless-cms-hexo)拉取内容并自动触发重建。

## 真实场景实拍

### 内置 VanBlog Agent：全屏工作台 & 无遮罩可拖拽分栏（`⌘J`）

| 全屏工作台 `/admin/agent`：并行调用工具、思考过程与写操作审批卡 | 编辑器无遮罩分栏 `⌘J`：左编正文、右拖宽对话、自动感知当前文章 |
| --- | --- |
| ![VanBlog Agent 全屏工作台](docs/public/assets/v2/agent-fullscreen-light.webp) | ![编辑器无遮罩可拖拽分栏 Agent](docs/public/assets/v2/agent-split-editor-light.webp) |

### 外接自定义 MCP 工具发现 & 签名双线一键热更新（OTA）

| AI 预设 + 外接 Streamable HTTP MCP 实时发现工具 | GEO AI 爬虫策略 + Ed25519 签名双线热更新（失败自动回滚） |
| --- | --- |
| ![AI 模型与外接 MCP 工具发现](docs/public/assets/v2/admin-ai-mcp-settings-light.webp) | ![GEO 策略与签名双线 OTA 热更新](docs/public/assets/v2/admin-ota-update-light.webp) |

### 管理后台仪表盘与双模式编辑器

| 仪表盘：访问统计、草稿与站点状态 | 双模式编辑器：源码 / 富文本互切与实时 SEO & GEO 体检 |
| --- | --- |
| ![管理后台仪表盘](docs/public/assets/v2/admin-dashboard-light.webp) | ![双模式编辑器](docs/public/assets/v2/admin-editor-light.webp) |

### 多骨架主题实拍（[查看全部 12 套亮/暗主题](https://vanblog.mereith.com/marketplace/themes)）

| `vanblog-v2`（新站默认 Studio 骨架） | `research-folio`（学术主页骨架：论文 / 项目 / 笔记） |
| --- | --- |
| ![Studio 主题](docs/public/assets/themes/vanblog-v2-light.webp) | ![Research Folio 学术主题](docs/public/assets/themes/research-folio-light.webp) |

| `atelier-bento`（Bento 杂志网格骨架） | `terminal-cyber`（极客终端暗色时间线骨架） |
| --- | --- |
| ![Atelier Bento 主题](docs/public/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber 主题](docs/public/assets/themes/terminal-cyber-dark.webp) |

## 写作与维护

| 想做的事 | 在哪里操作 |
| --- | --- |
| 写教程 | 在编辑器输入 `/` 插入表格、代码或公式，预览 Markdown、KaTeX 和 Mermaid 图。 |
| 找回旧稿 | 在历史版本中查看和恢复之前的内容。可将整站文章导出为带 Front Matter 的 Markdown ZIP。 |
| 管理图片 | 选择本地目录或 S3 兼容存储（R2 / S3 / MinIO / OSS），在后台压缩 WebP、添加水印、清理未引用图片或转存外链。 |
| 管理评论 | 在后台回复和审核原生内置评论（无需外挂 Waline，升级时自动迁移历史评论）。 |

## 内置运营 Agent、MCP、WebMCP 与 GEO

### 1. 后台内置对话式 Agent（全屏 `/admin/agent` + 无遮罩可拖拽分栏 `⌘J`）与外接自定义 MCP
进入后台「系统设置 → AI 助手 & MCP」，一键套用 **DeepSeek / OpenAI / Anthropic / OpenRouter / Ollama** 预设并保存，即可使用两种无缝共享同一会话的交互形态：

- **全屏工作台（`/admin/agent`）**：左侧常驻技能切换、50 原生工具 / 外接 MCP 状态与安全护栏开关，主画布宽屏呈现 Markdown 数据表格、深度思考过程与审批卡片。
- **无遮罩可拖拽分栏（`⌘J` / `Ctrl+J`）**：桌面端直接与文章列表、双模式编辑器、评论、设置页并排显示（**零遮罩、不阻断左侧任何操作**），拖动分隔线自由调宽（双击还原默认），编辑文章时自动感知当前文章/草稿 ID；移动端自动切为圆角底部抽屉。
- **直连 50 个原生工具 + 外接任意自定义 MCP Server**：写稿润色、PV/UV 流量与内容健康分析、修改站点/多级菜单/友链/社交/自定义页/主题/插件、审评与违禁词治理一步到位；在设置里添加任意 Streamable HTTP MCP Server 并点击「测试并发现工具」，内置 Agent 即自动合并调用。
- **人机协作安全护栏**：只读工具自动执行并做 `<tool_output untrusted="true">` 防注入隔离；写操作默认暂停弹出「批准/拒绝」审批卡并展示完整 JSON 参数（支持按会话切换自动执行）。

### 2. 编辑器内划词 Diff 润色
在 Markdown / 富文本编辑器中划词即可改写、纠错、精简、翻译或生成摘要。替换正文前会自动保存历史版本，支持逐行 Diff 对比。

### 3. 服务端原生 MCP（`/api/mcp` · 50 个工具）
如果想从 Claude Code、Cursor、Codex 等外部客户端直接操作博客，在后台创建 API Token，把下面的域名和令牌换成自己的：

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

外部客户端与内置 Agent 共享全部 **50 个原生工具**（文章/草稿/版本、分类标签、评论与违禁词、站点全量配置、菜单/友链/社交/自定义页、主题/插件、深度访客与内容健康分析、图床与 ISR）。请妥善保管令牌，详见 [内置 Agent 与 MCP 指南](https://vanblog.mereith.com/features/ai-mcp)。

### 4. 浏览器原生 WebMCP 与面向 AI 的结构化输出（GEO）
- **浏览器 WebMCP**：在支持 `navigator.modelContext` / `document.modelContext` 的浏览器 Agent 环境中，前台原生暴露检索文章、读取当前文章 Markdown、切换语言/明暗主题、提交评论等工具，后台暴露草稿、发布、审评、备份等工具。
- **Markdown 直出与索引文件**：自动生成 `/llms.txt`、`/llms-full.txt`、`/feed.json` 与 SSR JSON-LD；任意公开文章均可通过 `/post/:id.md` 或发送 `Accept: text/markdown` 直接获取原始 Markdown（严格排除加密与隐藏文章），后台可按需设置 AI 爬虫 `robots.txt` 策略。

### 5. 部署与主题开发 Agent Skills

仓库提供两套可选的 Agent Skills（`vanblog-ops` 部署排障、`vanblog-theme-dev` 主题开发与 Hexo 迁移）：

```bash
npx skills add Mereithhh/vanblog
```

详见 [Agent Skill 指南](https://vanblog.mereith.com/features/agent-skill) 与 [Theme Engine v2 / Headless CMS / Hexo 桥接指南](https://vanblog.mereith.com/features/headless-cms-hexo)。

## 主题、插件与自定义前端

- **更换外观**。在 `/admin/site/theme` 选择 12 套内置多语言主题之一，或在线自定义 CSS、页头和脚本。每套主题都有独立的页头与导航布局；学术主页可按分类展示论文、项目和研究笔记。新站默认使用 Studio，老站升级保留原来的主题。支持通过 `.vbtheme.json` 在不同站点间导入导出主题。
- **增加功能**。在 `/admin/site/plugin` 按需启用阅读进度条、图片灯箱、文章导读卡、IndexNow 推送、定时备份等 12 款内置插件，或编写自定义钩子插件。
- **保留已有前端**。在 `/admin/site/setting?tab=cms` 开启纯 Headless CMS 模式（或设置 `VAN_BLOG_CMS_ONLY=true`），通过 `/api/public/cms/export` 获取公开内容，用 Webhook 通知外部前端重新构建。

本地开发时，先运行 `pnpm build`，再运行 `pnpm preview:themes`，打开 `dist/vanblog-preview.html` 即可离线对比明暗模式和不同屏幕宽度。安装 Playwright Chromium 后，加上 `--screenshots` 可在 `dist/themes` 生成主题市场预览图。

## 用 Docker 部署

### 新站使用 SQLite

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

### 已有 MongoDB 站点

升级前先备份数据库、图片和部署配置。继续用 MongoDB 时，保留现有数据库连接和挂载目录，按[升级与回滚指南](https://vanblog.mereith.com/guide/update)更新镜像。想改用 SQLite，可按[迁移指南](https://vanblog.mereith.com/features/sqlite)导出文章和旧版 Waline 评论，核对数据后再切换。

### 使用管理脚本

```bash
curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

文档站不可达时，可使用 GitHub Raw 镜像：

```bash
curl -L https://raw.githubusercontent.com/Mereithhh/vanblog/master/scripts/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

更多部署方式（宝塔面板 / 群晖 NAS / Kubernetes / 反向代理）请查看：[快速上手](https://vanblog.mereith.com/guide/get-started) · [反代指南](https://vanblog.mereith.com/reference/reverse-proxy)。

## 常见问题

- [备份与迁移（含 MongoDB → SQLite）](https://vanblog.mereith.com/guide/backup)
- [升级与回滚指南](https://vanblog.mereith.com/guide/update)
- [原生内置评论与邮件通知配置](https://vanblog.mereith.com/features/comment)
- [反代与缓存配置（Nginx / 宝塔 / Cloudflare）](https://vanblog.mereith.com/reference/reverse-proxy)
- [更多常见问题 FAQ](https://vanblog.mereith.com/faq/)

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
- **开发指南**：[贡献与本地开发](https://vanblog.mereith.com/contribution) · [完整更新日志](CHANGELOG.md)

## 打赏与捐赠

如果觉得 VanBlog 对你有帮助，欢迎请作者喝杯咖啡！打赏时可备注名称，会陆续收录到下方列表。

<p align="center">
  <img alt="打赏-微信" src="img/wechat.jpg" width="200" />
  <img alt="打赏-支付宝" src="img/ali-pay.jpg" width="200" />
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
  <img src="img/lighthouse.png" alt="Lighthouse" width="400" />
</p>

## 开源协议

VanBlog 基于 [GNU General Public License v3.0](LICENSE) 协议开源。
