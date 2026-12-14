---
home: true
icon: home
index: false
heroText: VanBlog v2.5
heroImage: /merge.png
tagline: AI 时代的新博客（AI-Native Blog）· 全屏 & 无遮罩分栏对话式 Agent（⌘J）· 50 原生 MCP 工具 + 外接自定义 MCP · 签名双线一键热更新 · 全栈 GEO · 单容器 SQLite
actions:
  - text: 💡 快速上手
    link: /guide/get-started.html
    type: primary

  - text: 🤖 内置 Agent & MCP
    link: /features/ai-mcp.html
    type: secondary

  - text: ⚡ 签名一键热更新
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
  - title: 全屏 & 无遮罩可拖拽分栏 Agent（⌘J）+ 外接 MCP
    icon: robot
    details: 配好 DeepSeek / OpenAI / Anthropic 即可在独立全屏工作台或编辑器旁无遮罩分栏（支持拖拽调宽、双模式共享会话）对话运营：直连 50 个原生工具，支持外接自定义 HTTP MCP 与自定义 Skills，写操作默认弹审批卡确认

  - title: Ed25519 签名国内外双线一键热更新（OTA）
    icon: cloud-arrow-up
    details: 常规版本迭代告别 SSH 重建容器：后台一键并发探测国内镜像与 GitHub Releases，Ed25519 验签 + SHA256 校验，5 秒平滑热切且 30 秒健康检查异常自动回滚，零软链设计兼容群晖/威联通 NAS 与边缘设备

  - title: 全栈 GEO 与 AI 检索原生友好
    icon: globe
    details: 开箱提供动态 /llms.txt 与 /llms-full.txt、/post/:slug.md 与 Accept: text/markdown 内容协商、SSR JSON-LD、JSON Feed 与 AI 爬虫 robots.txt 预设，让搜索引擎和 AI 助手精准引用你的文章

  - title: 外部 AI / Agent 生态友好（MCP + WebMCP + Skills）
    icon: code
    details: 原生暴露 /api/mcp（50 个工具）与浏览器 WebMCP（12 个工具），配套 npx skills add Mereithhh/vanblog 官方技能包，让 Claude Code、Cursor、Codex 无缝接管写稿、改配置与运维

  - title: 高度可定制 & 二次开发友好（12 主题 · 12 插件 · Headless CMS）
    icon: palette
    details: 12 套三语主题运行在 7 套独立布局骨架上，支持 .vbtheme.json 导入导出、12 款内置与自定义插件，以及纯 Headless CMS 模式与 @vanblog/hexo-bridge 桥接

  - title: CodeMirror 6 ↔ TipTap 双模式无损编辑器
    icon: pen-nib
    details: 源码与富文本一键无损互切，实时预览代码高亮、KaTeX 公式与 Mermaid 流程图，内置划词逐行 Inline AI Diff 润色与历史版本快照

  - title: 单容器 SQLite / MongoDB 双引擎
    icon: database
    details: 内置 Drizzle ORM 与嵌入式 SQLite，一行 Docker 命令约 165 MiB 零外部数据库开箱部署；同时 100% 兼容既有 MongoDB 自动无缝升级

  - title: 100% 原生内置评论与 S3 / R2 图床
    icon: comments
    details: 彻底取代外挂 Waline 子进程（支持违禁词、先审后发与邮件/Webhook 通知），原生支持本地与 S3/R2/MinIO/OSS 图床、WebP/AVIF 压缩、分页灯箱与自动 HTTPS

copyright: false
footer: GPL-3.0 协议 | Copyright © 2022-present Mereith
---

## 真实场景实拍

### VanBlog Agent：全屏工作台 & 编辑器无遮罩可拖拽分栏

| 全屏工作台 `/admin/agent`：并行调用工具与写操作审批卡 | 编辑器无遮罩分栏 `⌘J`：左写文章、右拖宽对话、零遮挡 |
| --- | --- |
| ![VanBlog Agent 全屏工作台](/assets/v2/agent-fullscreen-light.webp) | ![编辑器无遮罩可拖拽分栏 Agent](/assets/v2/agent-split-editor-light.webp) |

### 外接自定义 MCP 工具发现 & 签名双线一键热更新

| AI 模型预设 + Streamable HTTP MCP 实时工具发现 | GEO 爬虫策略 + Ed25519 签名双线 OTA 热更新 |
| --- | --- |
| ![AI 模型与外接 MCP 工具发现](/assets/v2/admin-ai-mcp-settings-light.webp) | ![GEO 策略与签名双线 OTA 热更新](/assets/v2/admin-ota-update-light.webp) |
