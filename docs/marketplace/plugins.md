---
title: 官方插件市场
icon: plug
order: 2
---

# 🧩 VanBlog 官方插件市场

由 **Mereith** 持续维护，覆盖 **阅读增强、SEO 收录、互动增长、AI 辅助与运维自动化** 五大场景。所有官方插件均支持 **多语言自动联动（随访客切换 `简 / EN / 繁` 实时更新）** 与亮/暗模式适配。

> - **机器可读注册表（供后台一键同步）**：[`https://vanblog.mereith.com/marketplace/plugins.json`](https://vanblog.mereith.com/marketplace/plugins.json)
> - **使用方式**：进入后台 **插件管理 → 官方插件市场**，一键开关或点击 **配置** 通过表单修改参数，保存后自动触发前台增量渲染。

## 官方插件目录（12 款）

### 📖 阅读体验（Reading）

| 插件名称 | Plugin ID | 默认状态 | 功能说明 |
| --- | --- | --- | --- |
| **文章阅读进度条** | `vanblog-reading-progress` | ✅ 开启 | 页面顶部丝滑滚动进度条，支持自定义颜色与高度 |
| **阅读时长估算增强** | `vanblog-reading-time` | ✅ 开启 | 精确统计中英文字数，在文章顶部显示多语言预计阅读时长徽章 |
| **文章图片灯箱放大** | `vanblog-image-lightbox` | ✅ 开启 | 点击文章正文任意图片全屏放大预览，支持 ESC 与点击背景关闭 |
| **外链安全增强** | `vanblog-external-links` | ✅ 开启 | 自动为正文外链补充 `target="_blank"` 与 `rel="noopener noreferrer nofollow"` |

### 🔍 SEO 收录（SEO）

| 插件名称 | Plugin ID | 默认状态 | 功能说明 |
| --- | --- | --- | --- |
| **SEO 结构化数据 (JSON-LD)** | `vanblog-seo-jsonld` | ✅ 开启 | 自动为文章与首页注入 Schema.org `BlogPosting` / `WebSite` 结构化数据 |
| **IndexNow 搜索引擎即时推送** | `vanblog-sitemap-ping` | ⚪ 按需 | 发布或更新文章时自动调用 IndexNow 接口加速 Bing/Yandex 等收录 |

### 💬 互动与增长（Engagement）

| 插件名称 | Plugin ID | 默认状态 | 功能说明 |
| --- | --- | --- | --- |
| **顶部双语公告栏** | `vanblog-announcement-bar` | ⚪ 按需 | 可关闭的顶部站点公告条，支持配置中/英文双语内容并随访客语言实时切换 |
| **复制文本附带版权声明** | `vanblog-copy-copyright` | ⚪ 按需 | 读者复制超过阈值的正文时，自动在末尾附带当前语言版本的原文链接 |
| **文末 RSS / 订阅卡片** | `vanblog-rss-footer` | ⚪ 按需 | 在每篇文章末尾渲染双语订阅引导卡片，可自定义指向 `/feed.xml` 或 Newsletter |

### ✨ AI 增强（AI）

| 插件名称 | Plugin ID | 默认状态 | 功能说明 |
| --- | --- | --- | --- |
| **文章智能导读卡片** | `vanblog-ai-summary-card` | ⚪ 按需 | 在文章顶部自动生成可折叠的结构化导读卡片，提炼开篇摘要与核心章节 |

### ⚙️ 运维与通知（Operations）

| 插件名称 | Plugin ID | 默认状态 | 功能说明 |
| --- | --- | --- | --- |
| **定时自动备份** | `vanblog-auto-backup` | ⚪ 按需 | 每日定时导出全站数据至 `/app/static/backups`，并按保留份数自动轮转清理 |
| **多渠道消息推送 (Webhook)** | `vanblog-webhook-notifier` | ⚪ 按需 | 新文章或新评论触发时向飞书、钉钉、Slack、Discord、Bark、Telegram 推送 JSON |

## 编写自定义插件 & 投稿

VanBlog 支持在后台直接编写自定义插件（无需重建镜像）：

- **前端插槽**：`headHtml`（注入 `<head>`）、`bodyEndHtml`（注入页面底部）、`articleBottomHtml`
- **服务端钩子**：`afterCreateArticle`、`afterUpdateArticle`、`afterComment`、`onBackup`（运行于 `node:vm` 3 秒超时安全沙箱）
- **多语言联动**：前端插件可读取 `window.__VANBLOG_LOCALE__` 并监听 `window.addEventListener('vanblog:locale-change', ...)`

欢迎向 [Mereithhh/vanblog](https://github.com/Mereithhh/vanblog) 提交 PR 将你的插件加入 `docs/.vuepress/public/marketplace/plugins.json`！
