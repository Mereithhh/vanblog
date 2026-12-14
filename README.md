<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog</h1>

<p align="center">
  <strong>An AI-native self-hosted blog built for the AI era.</strong><br/>
  Built-in interactive Agent (`⌘J`), full-stack GEO, MCP/WebMCP &amp; Agent Skills, 12 multi-shell themes, Headless CMS — all in one ~165 MB Docker container with SQLite.
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog?color=ef4444" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml/badge.svg" alt="Release workflow" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL%20v3-yellow.svg" alt="GPL v3 license" /></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com/en/"><strong>📖 English Docs</strong></a> ·
  <a href="https://vanblog.mereith.com"><strong>🇨🇳 中文文档</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/themes"><strong>🎨 Theme Marketplace (12)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/plugins"><strong>🧩 Plugin Marketplace (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ Live Demo (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/features/agent-skill"><strong>⚡ Agent Skill</strong></a> ·
  <a href="https://www.mereith.com/post/203"><strong>✍️ Why v2 (Author's Note)</strong></a>
</p>

## What makes VanBlog AI-native

- **Built-in interactive Agent (`⌘J`).** Connect DeepSeek, OpenAI, Anthropic, or any OpenAI-compatible API key and open the studio Agent drawer (desktop drawer with wide mode + mobile bottom sheet) right inside `/admin`. It runs a zero-bloat tool-calling harness over all **50 VanBlog native tools** (articles, drafts, comments, site settings, menus, friend links, socials, custom pages, themes, plugins, deep PV/UV & content-health analytics), supports **custom external HTTP MCP servers**, and ships with 5 built-in skills plus custom skills. Read-only queries run automatically, while writes pause for one-click approval (or optional per-session auto-approve).
- **GEO-friendly out of the box.** Dynamic `/llms.txt` and `/llms-full.txt`, clean Markdown at `/post/:slug.md` and `Accept: text/markdown` content negotiation, SSR JSON-LD (`WebSite`, `BlogPosting`, `FAQPage`), JSON Feed (`/feed.json`), and AI crawler presets in `robots.txt`.
- **AI & external agent friendly.** Expose `/api/mcp` (50 MCP tools covering full content, site config, themes/plugins, and deep analytics) and browser-native WebMCP (12 tools), plus official skills via `npx skills add Mereithhh/vanblog` so Claude Code, Codex, or your own agent can operate your blog cleanly.
- **Highly customizable & developer friendly.** 12 trilingual themes across 7 distinct layout shells, `.vbtheme.json` import/export, 12 built-in + custom plugins, pure Headless CMS mode (`VAN_BLOG_CMS_ONLY=true`) with `@vanblog/hexo-bridge`, and zero-dependency SQLite (with automatic MongoDB compatibility).
- **Zero-compromise core blogging.** Dual-mode editor (CodeMirror 6 Markdown ↔ TipTap rich text), line-by-line Inline AI diff, native built-in comments with forbidden-word filtering, native S3/R2/RustFS/local WebP image hosting, and automatic HTTPS in a single Docker container.

## Start here

- **Try the studio & Agent.** Open the [demo admin](https://blog-demo.mereith.com/admin/user/login) (`demo` / `demo`), switch between Markdown and rich text, or press `⌘J` to preview the built-in VanBlog Agent drawer. (The public demo disables writes and live LLM calls.)
- **Self-host in one minute.** Follow the [installation guide](https://vanblog.mereith.com/en/guide/get-started) and create an administrator at `/admin`. New sites default to embedded SQLite; existing MongoDB deployments upgrade seamlessly.
- **Pick a layout shell or go Headless.** Try Terminal for technical notes, Research Folio for an academic homepage, Editorial for long-form essays, or [pull public posts into Hexo](https://vanblog.mereith.com/en/features/headless-cms-hexo) with webhook rebuilds.

## Preview

### Admin studio and dual-mode editor

| Dashboard: traffic, drafts and ecosystem status | Dual-mode editor: source / rich-text switch & live SEO/GEO checks |
| --- | --- |
| ![Admin Dashboard](docs/public/assets/v2/admin-dashboard-light.webp) | ![Dual-Mode Editor](docs/public/assets/v2/admin-editor-light.webp) |

### Distinct theme shells ([browse all 12 light & dark themes](https://vanblog.mereith.com/en/marketplace/themes))

| `vanblog-v2` (default Studio shell for new blogs) | `research-folio` (Academic shell: papers, projects & notes) |
| --- | --- |
| ![Studio Theme](docs/public/assets/themes/vanblog-v2-light.webp) | ![Research Folio Theme](docs/public/assets/themes/research-folio-light.webp) |

| `atelier-bento` (Bento magazine grid shell) | `terminal-cyber` (Dark terminal timeline shell) |
| --- | --- |
| ![Atelier Bento Theme](docs/public/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber Theme](docs/public/assets/themes/terminal-cyber-dark.webp) |

## Everyday tasks

| Task | Where to start |
| --- | --- |
| Write a tutorial | Type `/` to insert tables, code or equations. Preview Markdown, KaTeX and Mermaid diagrams in the editor. |
| Recover a draft | Open revision history to restore a previous version. Export all posts as a Markdown ZIP with Front Matter. |
| Manage images | Choose local or S3-compatible storage (R2 / S3 / MinIO / OSS). Compress to WebP, add watermarks, clean up unreferenced files or import remote images. |
| Moderate comments | Review and reply to native built-in comments (no external Waline container needed; legacy Waline comments migrate automatically). |

## Built-in Studio Agent, MCP, WebMCP & GEO

### 1. Built-in Interactive Studio Agent (`⌘J` / `Ctrl+J`) & Custom MCP
Open **Settings → AI Assistant & MCP**, pick a one-click preset (**DeepSeek**, **OpenAI**, **Anthropic**, **OpenRouter**, or **Ollama**), and press `⌘J` anywhere in `/admin` (desktop drawer with wide mode + mobile bottom sheet):

- **50 native operational tools**: Draft/polish posts, analyze PV/UV traffic & content health (untagged posts, duplicate tags, comment backlog), edit site info, header menus, friend links, socials, `/about`, custom pages, custom CSS/JS/head, switch/configure themes, toggle plugins, and moderate comments.
- **Attach any external custom MCP server**: Add Streamable HTTP MCP servers (search, GitHub, Notion, Fetch, or your own internal tools) right in Settings with live **Test & Discover Tools** — the built-in Agent automatically discovers and calls them alongside VanBlog's 50 native tools.
- **5 built-in skills + custom skills & safety guardrails**: Read-only tools auto-run inside an `<tool_output untrusted="true">` prompt-injection boundary; write/config/publish/delete calls default to one-click **Approve / Reject** cards (with an optional per-session auto-approve toggle). DeepSeek `reasoning_content` streams into a collapsible thinking trace.

### 2. In-editor Inline AI Diff & Polish
Inside the Markdown/rich-text editor, proofread drafts, rewrite selections with line-by-line inline diffs, shorten paragraphs, translate text, or generate summaries. A revision snapshot is saved automatically before replacing text.

### 3. Native Server MCP (`/api/mcp` · 50 Tools)
To operate your blog from external MCP clients such as Claude Code, Cursor, or Codex, create an API token in the admin and configure:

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

External clients get the exact same **50 tools**: articles, drafts, revisions, categories/tags, comments & forbidden words, site settings, menus, friend links, socials, custom pages, custom CSS/JS/head, themes, plugins, deep PV/UV & content-health analytics, images, and ISR. Keep the token private. See the [Studio Agent & MCP Guide](https://vanblog.mereith.com/en/features/ai-mcp).

### 4. Browser WebMCP and agent-ready endpoints (GEO)
- **Native Browser WebMCP**: In browsers supporting `navigator.modelContext` / `document.modelContext`, public pages expose tools to search posts, read the current post as Markdown, switch locale/theme and submit comments; the admin exposes draft, publish, moderation and backup tools.
- **Direct Markdown & indexing**: Serves `/llms.txt`, `/llms-full.txt`, `/feed.json` and SSR JSON-LD out of the box. Any public post can be fetched as clean Markdown via `/post/:id.md` or `Accept: text/markdown` (encrypted and hidden posts are strictly excluded), with configurable AI crawler presets for `robots.txt`.

### 5. Agent Skills for operations and theme development

Install both official skills (`vanblog-ops` for deployment/troubleshooting and `vanblog-theme-dev` for Theme Spec v2 & Hexo migration):

```bash
npx skills add Mereithhh/vanblog
```

See [skills/vanblog-ops/SKILL.md](skills/vanblog-ops/SKILL.md), [skills/vanblog-theme-dev/SKILL.md](skills/vanblog-theme-dev/SKILL.md), and the [Headless CMS & Hexo Bridge Guide](https://vanblog.mereith.com/en/features/headless-cms-hexo).

## Themes, plugins and custom frontends

- **Change the design.** Pick one of 12 multilingual themes under `/admin/site/theme`, customize CSS/headers/scripts, or move a theme between blogs with `.vbtheme.json`. Each theme ships its own header and layout shell; Research Folio groups papers, projects and notes by category. New blogs start with Studio; upgrades preserve your active theme.
- **Add features.** Enable a reading progress bar, image lightbox, AI summary card, IndexNow ping or scheduled backups under `/admin/site/plugin`. Choose from 12 built-in plugins or run a custom sandboxed hook.
- **Keep your frontend.** Enable pure headless CMS mode under `/admin/site/setting?tab=cms` (or `VAN_BLOG_CMS_ONLY=true`), pull public posts from `/api/public/cms/export`, and trigger external rebuilds via webhook.

For local previews, run `pnpm build` and `pnpm preview:themes`, then open `dist/vanblog-preview.html` to compare themes across screen sizes in light and dark mode. With Playwright Chromium installed, add `--screenshots` to generate gallery images under `dist/themes`.

## Docker quick start

### Start a new blog with SQLite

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

Or use [docker-compose-sqlite.yml](docker-compose/docker-compose-sqlite.yml).

### Existing MongoDB sites

Back up your database, static files and config before upgrading. To stay on MongoDB, keep your existing database connection and volumes and follow the [upgrade & rollback guide](https://vanblog.mereith.com/en/guide/update). To switch to SQLite, follow the [SQLite migration guide](https://vanblog.mereith.com/en/features/sqlite) to migrate posts and legacy Waline comments.

### Guided setup script

```bash
curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

Fallback via GitHub raw:

```bash
curl -L https://raw.githubusercontent.com/Mereithhh/vanblog/master/scripts/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

See [Getting Started](https://vanblog.mereith.com/en/guide/get-started) and [Reverse Proxy Guide](https://vanblog.mereith.com/en/reference/reverse-proxy) for Nginx, Cloudflare, NAS and Kubernetes setups.

## FAQ

- [Backup & Migration (MongoDB → SQLite)](https://vanblog.mereith.com/en/guide/backup)
- [Upgrade & Rollback Guide](https://vanblog.mereith.com/en/guide/update)
- [Built-in Comments & SMTP Notifications](https://vanblog.mereith.com/en/features/comment)
- [Reverse Proxy & Cache Rules (Nginx / Cloudflare)](https://vanblog.mereith.com/en/reference/reverse-proxy)
- [More Frequently Asked Questions](https://vanblog.mereith.com/en/faq/)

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

- [Documentation](https://vanblog.mereith.com/en/) · [Changelog](CHANGELOG.md) · [Development Guide](https://vanblog.mereith.com/en/contribution)
- [GitHub Issues](https://github.com/Mereithhh/vanblog/issues/new/choose) · [QQ Group](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)

<p align="center">
  <img alt="Donate with WeChat Pay" src="img/wechat.jpg" width="200" />
  <img alt="Donate with Alipay" src="img/ali-pay.jpg" width="200" />
</p>

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=Mereithhh/vanblog&type=Date)](https://star-history.com/#Mereithhh/vanblog&Date)

## License

VanBlog is licensed under the [GNU General Public License v3.0](LICENSE).
