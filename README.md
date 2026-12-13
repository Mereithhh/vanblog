<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog v2.0</h1>

<p align="center">
  <strong>An AI-native, minimalist, all-in-one self-hosted personal blogging engine built for modern creators &amp; AI agents.</strong><br/>
  Vite 6 + React 19 Studio · Dual-Mode AI Editor (CodeMirror 6 ↔ TipTap) · Browser WebMCP + Server MCP · Full-Stack GEO (/llms.txt, .md, JSON-LD) · 11 i18n Themes · 12 Plugins · Single-Container SQLite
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
  <a href="https://vanblog.mereith.com/en/marketplace/themes"><strong>🎨 Theme Marketplace (11)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/plugins"><strong>🧩 Plugin Marketplace (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ Live Demo (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/features/agent-skill"><strong>⚡ Agent Skill</strong></a>
</p>

> [!IMPORTANT]
> **🚀 VanBlog `v2.0.0` — Rebuilt for the AI Era (Zero Ant Design Pro · Zero VuePress 2 · Zero Breaking Changes)!**
>
> - **Modern Vite 6 + React 19 Admin Studio**: Completely removed Umi 3 / React 17 / AntD 4 / Monaco. Linear-inspired minimalist engineering UI with Tailwind CSS v4, Radix UI, `⌘K` Command Palette, Recharts, Bento ecosystem status cards, light/dark modes, full `zh-CN / en / zh-TW` i18n, and zero-cache auto-reload.
> - **AI-Native Dual-Mode Editor**: Lossless bidirectional switching between **Source Mode (CodeMirror 6)** and **Rich Block Mode (TipTap WYSIWYG)** with Slash Commands (`/`), Selection Floating Inline AI + Line-by-Line Diff (auto-saves revision before replacing), Live SEO & GEO Audit Panel, KaTeX, Mermaid, and 100% Playwright E2E coverage.
> - **Browser WebMCP + Server MCP**: Native W3C/Chrome WebMCP (`document.modelContext` + declarative `<form toolname="post_comment">`) exposing 12 storefront & admin browser tools, alongside the 23-tool `/api/mcp` JSON-RPC 2.0 Server.
> - **Full-Stack SEO & GEO**: Dynamic `/llms.txt` & `/llms-full.txt`, `/post/:slug.md` & `Accept: text/markdown` content negotiation, SSR JSON-LD (`WebSite`, `Person`, `BlogPosting`, `BreadcrumbList`, auto `FAQPage`), `/feed.json`, and AI crawler `robots.txt` presets.
> - **Flagship `vanblog-v2` Theme (Zero Regression for Existing Sites)**: Fresh installs ship with the new `vanblog-v2` Studio theme (11 official i18n themes total, crafted by `Mereith`), while upgraded sites keep their existing theme 100% untouched.

## Preview

### New in v2.0.0

| v2.0 Admin Studio Dashboard (Vite + React 19) | AI-Native Dual-Mode Editor + Live GEO Audit |
| --- | --- |
| ![v2.0 Admin Dashboard](img/v2/v2-admin-dashboard.png) | ![v2.0 Dual-Mode Editor](img/v2/v2-admin-editor.png) |

| Flagship `vanblog-v2` Theme (New Installs) | Official Theme Marketplace (11 i18n Themes) |
| --- | --- |
| ![v2.0 Storefront Theme](img/v2/v2-storefront-studio.png) | ![v2.0 Theme Marketplace](img/v2/v2-admin-themes.png) |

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
