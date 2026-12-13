# v2.0 现代工作台、WebMCP 与全栈 SEO / GEO

VanBlog v2.0 是面向 AI 时代的一次全面重塑，从管理后台技术栈、双模式 AI-Native 编辑器，到浏览器原生 WebMCP 与面向 AI 搜索引擎的 GEO 优化，全部一步到位。

## 1. 告别 Ant Design Pro：现代 Vite + React 19 后台

- 彻底移除旧版 Umi 3 + React 17 + Ant Design Pro 4 + Monaco Editor 及 `--openssl-legacy-provider`。
- 全新采用 **Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + Radix UI + Lucide + Recharts + TanStack Table + cmdk (`⌘K`)** 重写。
- 采用 **Linear / Vercel 极简工程风 + Bento 生态状态卡**，原生支持亮/暗模式、移动端响应式抽屉、三语（`zh-CN` / `en` / `zh-TW`）与全站无缓存自动刷新机制。

## 2. AI-Native 双模式编辑器

- **源码模式（CodeMirror 6）** ↔ **富文本块级模式（TipTap 所见即所得）** 一键无损双向切换，完整保留标题、列表、任务清单、GFM 表格、代码块语言、KaTeX 公式与 `<!-- more -->` 截断线。
- **Slash Command `/`**：键入 `/` 快速插入章节、表格、Mermaid、KaTeX、FAQ 问答模板或直接触发 `/ai` 续写/摘要/表格/FAQ。
- **划词浮动 Inline AI + Line-by-Line Diff**：选中任意段落立即唤出润色、精简、扩写、译英文等动作，替换前自动生成历史快照，随时一键回滚。
- **右侧实时 SEO & GEO 体检面板**：实时评分并提示标题长度、章节结构、导语摘要、FAQ 问答、图片 Alt 与英文 pathname，支持 AI 一键补全。

## 3. 浏览器原生 WebMCP + 服务端 MCP Server

VanBlog v2.0 完整兼容最新 W3C / Chrome WebMCP 规范（优先注册到 `document.modelContext || navigator.modelContext`，同时在评论表单提供声明式 `<form toolname="post_comment">`）：

- **前台浏览器工具**：`search_posts`、`get_current_post_markdown`、`list_categories_and_tags`、`switch_site_locale`、`toggle_theme_mode`、`post_comment`。
- **后台浏览器工具**（复用登录态）：`create_or_update_draft`、`publish_article`、`moderate_pending_comments`、`switch_theme`、`toggle_plugin`、`trigger_backup`。
- 后台「系统设置 → AI 助手 & MCP」页提供实时 WebMCP 运行态与工具清单卡片。

## 4. 全栈 SEO & GEO（Generative Engine Optimization）

| 能力 | 路径 / 机制 | 说明 |
| --- | --- | --- |
| AI 站点索引 | `/llms.txt` & `/llms-full.txt` | 动态输出全站公开文章索引与完整 Markdown 正文（自动过滤加密/隐藏文章） |
| 文章纯 Markdown 协商 | `/post/:slug.md` & `Accept: text/markdown` | 返回含 YAML Front Matter 的纯 Markdown，附 `Link: rel="canonical"` 与 `X-Robots-Tag: noindex` |
| SSR 结构化数据 | JSON-LD `@graph` | 首屏自动注入 `WebSite`+`SearchAction`、`Person`、`BlogPosting`、`BreadcrumbList`，识别 `## FAQ` 自动生成 `FAQPage` |
| JSON Feed | `/feed.json` | 标准 JSON Feed v1.1 |
| AI 爬虫策略 | `/robots.txt` | 后台一键切换 `allow_all`（全部允许）、`search_only`（仅放行检索不用于训练）、`block_ai`（屏蔽 AI 爬虫） |

## 5. 前台新美学（老站零破坏）

- 新增官方旗舰主题 `vanblog-v2`（Studio V2，作者 Mereith），**全新安装初始化时自动激活**。
- 已有老站升级到 v2.0 后 **100% 保持原有激活主题（默认 `default` 经典样式）像素级不变**，随时可在后台「主题管理」一键体验 `vanblog-v2` 或切回 `default`。
