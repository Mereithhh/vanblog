---
title: Plugin Marketplace
icon: plug
order: 2
---

# 🧩 Official VanBlog Plugin Marketplace

Maintained by **Mereith**. Covers **Reading Experience, SEO, Engagement, AI Enhancement, and Operations**. Every frontend plugin automatically tracks `window.__VANBLOG_LOCALE__` and re-renders live when visitors switch languages!

> - **Machine-Readable Registry JSON**: [`https://vanblog.mereith.com/marketplace/plugins.json`](https://vanblog.mereith.com/marketplace/plugins.json)
> - **How to Use**: Open **Admin → Plugins**, toggle any plugin on/off, or click **Configure** to edit typed settings with zero restarts.

## Official First-Party Plugins (12)

### 📖 Reading Experience

| Plugin | ID | Default | Description |
| --- | --- | --- | --- |
| **Reading Progress Bar** | `vanblog-reading-progress` | ✅ On | Smooth scroll-linked reading progress indicator pinned to the top viewport |
| **Reading Time Estimator** | `vanblog-reading-time` | ✅ On | Calculates CJK & Latin word count and displays an auto-localized reading badge |
| **Image Zoom Lightbox** | `vanblog-image-lightbox` | ✅ On | Click any article image for full-screen zoom with ESC & backdrop dismiss |
| **Safe External Links** | `vanblog-external-links` | ✅ On | Automatically applies `target="_blank" rel="noopener noreferrer nofollow"` to external links |

### 🔍 SEO & Indexing

| Plugin | ID | Default | Description |
| --- | --- | --- | --- |
| **SEO JSON-LD Structured Data** | `vanblog-seo-jsonld` | ✅ On | Injects Schema.org `BlogPosting` & `WebSite` JSON-LD metadata |
| **IndexNow Search Engine Ping** | `vanblog-sitemap-ping` | ⚪ Optional | Pings IndexNow (Bing, Yandex, etc.) automatically on post publish/update |

### 💬 Engagement

| Plugin | ID | Default | Description |
| --- | --- | --- | --- |
| **Top Announcement Banner** | `vanblog-announcement-bar` | ⚪ Optional | Dismissible bilingual top banner that follows the visitor's active locale |
| **Copy Attribution Footer** | `vanblog-copy-copyright` | ⚪ Optional | Appends a localized source permalink when readers copy long excerpts |
| **Article Footer Subscribe Card** | `vanblog-rss-footer` | ⚪ Optional | Renders a localized RSS / Newsletter call-to-action box below each post |

### ✨ AI Enhancement

| Plugin | ID | Default | Description |
| --- | --- | --- | --- |
| **Smart Article Overview Card** | `vanblog-ai-summary-card` | ⚪ Optional | Collapsible top overview card summarizing key sections and opening takeaway |

### ⚙️ Operations

| Plugin | ID | Default | Description |
| --- | --- | --- | --- |
| **Scheduled Auto Backup** | `vanblog-auto-backup` | ⚪ Optional | Daily backup export to `/app/static/backups` with automatic retention rotation |
| **Webhook Notifier** | `vanblog-webhook-notifier` | ⚪ Optional | Sends real-time JSON alerts to Slack, Discord, Telegram, Feishu, DingTalk, or Bark |

## Build & Submit Custom Plugins

Custom plugins can be authored directly in **Admin → Plugins → Install Custom Plugin**:
- **Frontend slots**: `headHtml`, `bodyEndHtml`, `articleBottomHtml`
- **Backend hooks**: `afterCreateArticle`, `afterUpdateArticle`, `afterComment`, `onBackup` (executed in a 3s timeout `node:vm` sandbox)
- **Live i18n sync**: read `window.__VANBLOG_LOCALE__` and listen to `window.addEventListener('vanblog:locale-change', ...)`
