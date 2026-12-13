<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog v1.1</h1>

<p align="center">
  <strong>A fast, minimalist, all-in-one self-hosted personal blogging system built for the AI era.</strong><br/>
  Full i18n (ZH / EN / 繁) · 10 Original Themes &amp; Marketplace · 12 Official Plugins &amp; Marketplace · Single-Container SQLite · 100% Native Comments · MCP Server
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml/badge.svg" alt="Release workflow" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL%20v3-yellow.svg" alt="GPL v3 license" /></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com/en/"><strong>📖 English Docs</strong></a> ·
  <a href="https://vanblog.mereith.com"><strong>🇨🇳 中文官网</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/themes.html"><strong>🎨 Theme Marketplace (10)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/plugins.html"><strong>🧩 Plugin Marketplace (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ Live Demo (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/features/agent-skill.html"><strong>⚡ Agent Skill</strong></a>
</p>

> [!IMPORTANT]
> **🚀 VanBlog `v1.1.0` — Full Internationalization + Official Theme & Plugin Marketplaces!**
>
> Built for bloggers worldwide (default `zh-CN`, instant `English` & `繁體中文` switching):
> - **End-to-End i18n** — public storefront, admin dashboard, all 10 themes, 12 plugins, and bilingual docs (`vanblog.mereith.com/en/`).
> - **Official Theme Marketplace (10 Original Themes)** — preserves the classic `default` UI untouched, plus 9 handcrafted themes inspired by **Hexo (NexT, Fluid, Cactus)** and **[open-design](https://github.com/nexu-io/open-design)** (`Editorial Serif`, `Minimal Mono`, `Midnight Ocean`, `Swiss Brutalist`, `Atelier Bento`, `NexT Scholar`, `Fluid Glass`, `Terminal Cyber`, `Nordic Calm`).
> - **Official Plugin Marketplace (12 Ready-to-Use Plugins)** — Reading Progress Bar, Image Lightbox, Reading Time, Safe External Links, SEO JSON-LD, Bilingual Announcement Bar, Copy Attribution, RSS Subscribe Card, Smart Article Overview Card, IndexNow Search Ping, Scheduled Auto Backup & Webhooks.
> - **Single-Container SQLite (~171 MiB) + Native Comments + MCP Server (`/api/mcp`, 23 tools) + Official Agent Skill (`npx skills add Mereithhh/vanblog`)**.

## Preview

![VanBlog public blog and admin dashboard](img/合并.png)

### New in v1.0.0

| Theme Management (4 Built-in + Custom) | Plugin System (5 Official + Sandboxed Hooks) |
| --- | --- |
| ![Theme Management](img/v1/v1-admin-theme.png) | ![Plugin Management](img/v1/v1-admin-plugin.png) |

| AI Polish & Built-in MCP Server | In-Editor AI Agent Polish Drawer |
| --- | --- |
| ![AI & MCP Settings](img/v1/v1-admin-ai-mcp.png) | ![AI Polish Drawer](img/v1/v1-admin-editor-ai.png) |

| Quick Share, Reactions & Native Comments | Native Admin Comment Table (Zero iframe) |
| --- | --- |
| ![Native Comments & Reactions](img/v1/v1-comments.png) | ![Admin Comment Management](img/v1/v1-admin-comment.png) |

## ✨ Highlights in v1.0.0

| Pillar | What's Inside |
| --- | --- |
| **💾 Dual-Engine ORM** | Drizzle ORM + embedded **SQLite** for single-container zero-DB hosting; automatic detection & 100% backward compatibility for **MongoDB** plus `packages/cli/migrate.js` migration tool. |
| **🤖 AI Polish & MCP Server** | OpenAI-compatible **AI Polish Drawer** in the editor (polish, grammar, expand, summarize, tags, titles, translate) with auto-snapshots, plus a standard **MCP Server (`/api/mcp`)** with 23 tools. |
| **💬 100% Native Comments** | Built-in comment engine replacing external Waline: threaded replies, XSS-safe Markdown, emoji reactions, per-visitor like deduplication, moderation, SMTP/webhooks, native Admin table, and automatic Waline data migration. |
| **🎨 Theme Marketplace (10)** | Preserves the classic `default` UI out of the box; ships 10 original Light/Dark/i18n themes inspired by Hexo & [open-design](https://github.com/nexu-io/open-design), synced live with `vanblog.mereith.com/marketplace/themes.json`. |
| **🔌 Plugin Marketplace (12)** | 12 official built-in plugins (reading progress, image lightbox, reading time, smart overview, bilingual announcement bar, copy attribution, RSS CTA, SEO JSON-LD, IndexNow ping, auto-backup, webhooks, safe links) + sandboxed custom plugins. |
| **🌍 End-to-End i18n** | Default Chinese (`zh-CN`) with instant `English` and `繁體中文` switching across public blog, native comments, admin dashboard, themes, plugins, and bilingual docs. |
| **🖼️ Modern Image Hosting** | Local storage, **zero-dependency native S3-compatible storage** (Cloudflare R2 / AWS S3 / MinIO / Aliyun OSS), and PicGo; Sharp WebP/AVIF compression, Unicode watermarks, unused image cleanup, and remote transfer. |
| **⚡ Performance & Security** | Next.js 14 SSG + on-demand ISR, automatic on-demand HTTPS via Caddy, near-perfect Lighthouse scores, security hardening (#613/#615), and Playwright headless browser E2E CI. |
| **✍️ Complete Authoring** | ByteMD editor (KaTeX / Mermaid / Assembly syntax / clipboard upload), **revision history & one-click restore**, **article templates**, full Markdown ZIP export, quick share bar, custom `robots.txt`, and i18n (`zh-CN` / `zh-TW` / `en`). |

## 🤖 AI Article Polish & Native MCP Server

Connect **Claude Code**, **Cursor**, **Antigravity**, or any MCP-compatible AI agent directly to your VanBlog instance using an API Token generated in Admin -> Token Management:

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

Includes **23 MCP tools**, resources, and prompts: create/update/search/delete posts, manage & publish drafts, organize categories/tags, moderate & reply to comments, inspect/restore revision history, invoke AI polish, view analytics, and trigger ISR.

### Official VanBlog Agent Skill (`skills/vanblog-ops`)
Install the official VanBlog operations & troubleshooting Agent Skill into Claude Code, Codex, Antigravity, Cursor, or OpenClaw so your AI agent can deploy, migrate (MongoDB/Waline -> SQLite), troubleshoot reverse-proxy/HTTPS/cache issues, and publish via MCP end-to-end:

```bash
npx skills add Mereithhh/vanblog
```

See [skills/vanblog-ops/SKILL.md](skills/vanblog-ops/SKILL.md) and the [Agent Skill Guide](https://vanblog.mereith.com/features/agent-skill.html).

## 🎨 Theme System & 🔌 Plugin System

- **Themes (`/admin/site/theme`)**: Switch between 4 built-in themes (`default`, Editorial, Minimal, Midnight Ocean), edit CSS/Head/Script live, create custom themes, or attach a custom external renderer.
- **Plugins (`/admin/site/plugin`)**: Enable built-in plugins (SEO JSON-LD, Reading Time, Scheduled Auto-Backup, Multi-Channel Webhooks, External Links) or install sandboxed custom JavaScript hook plugins with frontend slots.

## ⚡ 30-Second Quick Start

### Single-Container SQLite (Zero External DB — Recommended)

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

Or use [docker-compose-sqlite.yml](docker-compose/docker-compose-sqlite.yml). Existing MongoDB deployments upgrade seamlessly with zero configuration changes—and can migrate to SQLite anytime with `node /app/cli/migrate.js`.

### Guided Setup Script

```bash
curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

Fallback via GitHub raw:

```bash
curl -L https://raw.githubusercontent.com/Mereithhh/vanblog/master/scripts/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

See [Getting Started](https://vanblog.mereith.com/guide/get-started.html) and [Reverse Proxy Guide](https://vanblog.mereith.com/reference/reverse-proxy.html) for Nginx, Cloudflare, NAS, and Kubernetes setups.

## Community Sites

Verified live as of Dec 2026. Want to showcase your VanBlog site? [Open an issue](https://github.com/Mereithhh/vanblog/issues/new/choose)!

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

## Community & Support

- [Documentation](https://vanblog.mereith.com) · [Changelog](CHANGELOG.md) · [Development Guide](https://vanblog.mereith.com/contribution.html)
- [GitHub Issues](https://github.com/Mereithhh/vanblog/issues/new/choose) · [QQ Group](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)

<p align="center">
  <img alt="Donate with WeChat Pay" src="img/wechat.jpg" width="200" />
  <img alt="Donate with Alipay" src="img/ali-pay.jpg" width="200" />
</p>

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=Mereithhh/vanblog&type=Date)](https://star-history.com/#Mereithhh/vanblog&Date)

## License

VanBlog is licensed under the [GNU General Public License v3.0](LICENSE).
