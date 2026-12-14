<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog</h1>

<p align="center">
  <strong>Write, publish and answer comments on your own server.</strong><br/>
  Run one Docker container. Write in Markdown or rich text, keep your posts, images and comments with you, and expose clean interfaces for AI agents out of the box.
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/Mereithhh/vanblog/release.yml?label=release" alt="Release workflow" /></a>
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

## Start here

- **Try the editor.** Open the [demo admin](https://blog-demo.mereith.com/admin/user/login) with `demo` for both username and password. Switch seamlessly between Markdown source and rich text, then preview mobile drawers and outlines. The demo is public and some write actions are disabled — keep personal details out of it.
- **Host a blog.** Follow the [installation guide](https://vanblog.mereith.com/en/guide/get-started) and create an administrator at `/admin`. New sites default to embedded SQLite; existing MongoDB sites can keep their database unchanged.
- **Choose a structural layout.** 12 built-in themes run across 7 distinct layout shells: try Terminal for technical notes, Research Folio for an academic homepage, Editorial for essays, or Atelier Bento for a portfolio. Switching themes leaves your posts intact, and upgrading preserves your active theme.
- **Keep your Hexo site.** Use VanBlog as a headless CMS for posts and images, and [pull public content into Hexo](https://vanblog.mereith.com/en/features/headless-cms-hexo) with automatic webhook rebuilds.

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

## AI editing, MCP, WebMCP and Markdown endpoints

### 1. In-editor AI assistant
Connect an OpenAI-compatible endpoint under **Settings → AI Assistant & MCP** to proofread drafts, rewrite selections with inline diffs, shorten paragraphs, translate text or generate summaries. A revision snapshot is saved automatically before replacing text.

### 2. Built-in MCP server (`/api/mcp`)
To manage your blog from an MCP client such as Claude Code, Cursor or Codex, create an API token in the admin and configure:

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

Your client can search posts, prepare drafts, publish articles, organize tags and reply to comments. Keep the token private — a client with this token can also edit and delete posts. See the [MCP Guide](https://vanblog.mereith.com/en/features/ai-mcp).

### 3. Browser WebMCP and agent-ready endpoints (GEO)
- **Native Browser WebMCP**: In browsers supporting `navigator.modelContext` / `document.modelContext`, public pages expose tools to search posts, read the current post as Markdown, switch locale/theme and submit comments; the admin exposes draft, publish, moderation and backup tools.
- **Direct Markdown & indexing**: Serves `/llms.txt`, `/llms-full.txt`, `/feed.json` and SSR JSON-LD out of the box. Any public post can be fetched as clean Markdown via `/post/:id.md` or `Accept: text/markdown` (encrypted and hidden posts are strictly excluded), with configurable AI crawler presets for `robots.txt`.

### 4. Agent Skills for operations and theme development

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
