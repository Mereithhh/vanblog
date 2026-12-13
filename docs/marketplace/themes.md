---
title: 官方主题市场
icon: palette
order: 1
---

# 🎨 VanBlog 官方主题市场

由 **Mereith** 持续维护，所有官方主题均原生支持 **亮色 / 暗黑模式**、**移动端响应式** 与 **完整多语言（简体中文 / English / 繁體中文）**。

> - **机器可读注册表（供后台一键同步）**：[`https://vanblog.mereith.com/marketplace/themes.json`](https://vanblog.mereith.com/marketplace/themes.json)
> - **使用方式**：升级到 VanBlog `v1.1.0+` 后，进入后台 **主题管理 → 官方主题市场** 即可浏览分类、预览色板、一键启用或安装社区主题。

## 官方原创主题目录（10 套）

| 主题名称 | Theme ID | 分类 | 设计灵感 | 亮点说明 | 作者 |
| --- | --- | --- | --- | --- | --- |
| **VanBlog 默认主题** | `default` | 经典 | VanBlog Classic | 100% 保持原版经典 UI、极致加载速度与零破坏升级体验 | Mereith |
| **书卷阅读 (Editorial)** | `editorial-serif` | 阅读 | [open-design](https://github.com/nexu-io/open-design) Editorial / Claude | 温润纸感底色、衬线排版与赤陶强调色，适合深度长文与技术专栏 | Mereith |
| **极简主义 (Minimal)** | `minimal-mono` | 极简 | [open-design](https://github.com/nexu-io/open-design) Minimal | 去阴影化、克制 1px 细线边框与居中单栏，让文字成为唯一主角 | Mereith |
| **深海夜色 (Midnight Ocean)** | `midnight-ocean` | 现代 | Midnight Ocean | 针对夜间阅读调优的深海军蓝与冰蓝高光，配合 Tokyo Night 代码高亮 | Mereith |
| **瑞士粗野网格 (Swiss Brutalist)** | `swiss-brutalist` | 现代 | [open-design](https://github.com/nexu-io/open-design) Brutalism & Swiss Grid | 硬朗 2px 墨黑描边、硬偏移阴影、波点网格与朱红强调色 | Mereith |
| **工坊便当盒 (Atelier Bento)** | `atelier-bento` | 现代 | [open-design](https://github.com/nexu-io/open-design) Atelier Zero & Bento | 温润 16px 大圆角卡片、柔和石灰色画布与毛玻璃导航栏 | Mereith |
| **学术经典 (NexT Scholar)** | `next-scholar` | 经典 | Hexo NexT | 标志性顶部 3px 墨线、清爽学术卡片与经典层级排版 | Mereith |
| **流光毛玻璃 (Fluid Glass)** | `fluid-glass` | 现代 | Hexo Fluid | 通透毛玻璃吸顶导航、晴空渐变背景与柔和层次阴影 | Mereith |
| **终端极客 (Terminal Cyber)** | `terminal-cyber` | 极客 | [open-design](https://github.com/nexu-io/open-design) Hermes Terminal & Hexo Cactus | 等宽代码标题、`>` 提示符装饰、荧光翠绿强调色与极客暗夜质感 | Mereith |
| **北欧霜雪 (Nordic Calm)** | `nordic-calm` | 极简 | Nord Palette | 日间雪原冷白配冰川蓝，夜间极夜灰蓝，久读护眼低疲劳 | Mereith |

## 如何在后台切换与深度定制

1. 打开后台 **主题管理**（`/admin/site/theme`），在 **已安装主题** 或 **官方主题市场** 中选择喜欢的风格，点击 **启用主题**。
2. 系统会自动触发 Next.js ISR 增量渲染，数秒内全站生效，无需重启容器。
3. 点击任意主题卡片上的 **配置与代码**，可在线调整：
   - **居中单栏布局**（`centeredLayout`）
   - **代码块高亮风格**（`default` / `github` / `atom-one-dark` / `tokyo-night`）
   - **主题强调色**（`--vanblog-accent`）与 **自定义正文字体**
   - **自定义 CSS / Head HTML / Script** 或接入外部自定义前端渲染器

## 投稿你的主题到官方市场

欢迎提交 PR 将你的原创主题收录进 `vanblog.mereith.com` 官方主题市场！

1. 在本地或后台导出你的主题 JSON（包含 `themeId`、`name`、`version`、`author`、`manifest.i18n`（含 `zh-CN` / `en` / `zh-TW`）、`config`、`customCss`）。
2. 向 [Mereithhh/vanblog](https://github.com/Mereithhh/vanblog) 提交 PR，更新 `docs/.vuepress/public/marketplace/themes.json` 并附亮/暗模式预览图。
3. 合并发版后，全球 VanBlog 用户的后台 **官方主题市场** 标签页将自动同步可见并支持一键安装。
