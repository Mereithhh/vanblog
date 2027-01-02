<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog</h1>

<p align="center">
  <strong>An open-source, self-hosted AI-native blog and headless CMS.</strong><br/>
  Review AI edits in your draft. Ask VanBlog Agent to find past posts, organize tags and manage comments.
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
  <a href="https://vanblog.mereith.com/en/marketplace/themes"><strong>🎨 Theme Marketplace (15)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/plugins"><strong>🧩 Plugin Marketplace (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ Live Demo (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/features/agent-skill"><strong>Guides for AI assistants</strong></a> ·
  <a href="https://www.mereith.com/post/203"><strong>✍️ Why v2 (Author's Note)</strong></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com/en/#try-writing"><picture><source media="(prefers-color-scheme: dark)" srcset="img/writing-en-dark.gif" /><img src="img/writing-en.gif" width="100%" alt="VanBlog AI writing demo showing a sentence selection, a shorter version, acceptance and undo" /></picture></a><br/>
  <a href="https://vanblog.mereith.com/en/#try-writing"><strong>Try an AI edit →</strong></a> · Preset example, no sign-in
</p>

## What makes VanBlog AI-native?

- **Edit in place.** Select a paragraph, shorten or translate it, then compare the changes line by line. Save your draft and open [VanBlog Agent](https://vanblog.mereith.com/en/features/ai-mcp) with `⌘J` or `Ctrl+J` to discuss the next edit.
- **Manage the blog in conversation.** Ask “Which posts still need tags?” Have the agent suggest tags for each one. By default, the built-in agent asks before editing, publishing or moderating comments.
- **Bring your own tools.** Connect Codex or Claude Code via MCP and turn a set of commits into a draft in VanBlog. You can also give the built-in agent access to your knowledge base.
- **Make public posts easy to read.** An [index and Markdown versions of published posts](https://vanblog.mereith.com/en/features/webmcp-geo) let compatible AI tools find articles and read the original text.

Use DeepSeek, OpenAI, Anthropic or a local Ollama model. You can also write in Markdown or rich text without a model and export your posts at any time. Already have a frontend? Use VanBlog as a [headless CMS](https://vanblog.mereith.com/en/features/headless-cms-hexo).

## Ready to read

VanBlog renders public posts as static HTML, including equations and highlighted code. Readers can start reading and open the mobile menu while the rest of the site scripts download. The browser only loads Mermaid when a page contains a diagram.

## Start here

1. [Explore the dashboard](https://blog-demo.mereith.com/admin/user/login). Use `demo` for both the username and password. Publishing and live AI are disabled. Other visitors can see drafts, so keep private data out of them.
2. [Start your blog](https://vanblog.mereith.com/en/guide/get-started). A new site can run in one Docker container with a local SQLite database. Existing MongoDB sites can keep their database.
3. [Pick a theme](https://vanblog.mereith.com/en/marketplace/themes). Preview all 15 themes in light and dark mode. Six animate as you switch between posts. Updates keep your chosen theme.

## What’s new

**[v2.13.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.2)** Hardens `/static` path normalization and scheduled backup file permissions so private backups, exports and non-image uploads stay blocked under non-normalized URLs (thanks to Mironshoh Davronov). [See changelog](https://vanblog.mereith.com/changelog)

**[v2.13.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.1)** Search article and draft titles for `C++`, `Node.js` or `[basics]` in the dashboard, VanBlog Agent and MCP. Punctuation now matches exactly.

**[v2.8.3](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.3)** hardens online update extraction and static file deletion against symlink and path traversal issues ([#637](https://github.com/Mereithhh/vanblog/issues/637)).

**[v2.8.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.2)** lets you dismiss the update above the navigation on the docs and demo sites. The demo sign-in page explains the shared account and draft visibility.

**[v2.8.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.1)** delivers public posts and highlighted code in the initial HTML. Readers can open the mobile menu while scripts download. [See the slow-network test](https://vanblog.mereith.com/en/blog/vanblog-2-8-1).

**[v2.8.0](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.0)** adds a live typography preview, article sidebar widgets and scheduled imports from public GitHub repositories into drafts.

[Preview the themes](https://vanblog.mereith.com/en/marketplace/themes) · [How to update](https://vanblog.mereith.com/en/guide/update)

## A look inside

### VanBlog Agent beside your draft or in a full window

| Plan a post in a full window | Ask for suggestions beside your draft |
| --- | --- |
| ![Full-screen chat](docs/public/assets/v2/agent-fullscreen-light.webp) | ![Resize the chat alongside a draft](docs/public/assets/v2/agent-split-editor-light.webp) |

### From draft to published post

| Writing with live preview | The published post |
| --- | --- |
| ![Markdown and live preview with a callout and code](docs/public/assets/v2/admin-editor-light.webp) | ![The same post with a table of contents](docs/public/assets/v2/article-reader-light.webp) |

### Manage the blog

| Check traffic and pending work | Checking for updates |
| --- | --- |
| ![Dashboard with sample data](docs/public/assets/v2/admin-dashboard-light.webp) | ![Check for updates and choose a download source](docs/public/assets/v2/admin-ota-update-light.webp) |

### Theme previews ([see all 15](https://vanblog.mereith.com/en/marketplace/themes))

| Studio for personal blogs | Research Folio for projects and notes |
| --- | --- |
| ![Studio](docs/public/assets/themes/vanblog-v2-light.webp) | ![Research Folio](docs/public/assets/themes/research-folio-light.webp) |

| Atelier Bento for portfolios | Terminal Cyber for technical notes |
| --- | --- |
| ![Atelier Bento](docs/public/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber](docs/public/assets/themes/terminal-cyber-dark.webp) |

## Everyday tasks

| Task | Where to start |
| --- | --- |
| Write a tutorial | Type `/` to insert tables, code or equations. Preview Markdown, KaTeX and Mermaid diagrams in the editor. |
| Recover a draft | Open revision history to restore a previous version. Export all posts as a Markdown ZIP with Front Matter. |
| Manage images | Choose local or S3-compatible storage (R2 / S3 / MinIO / OSS). Compress to WebP, add watermarks, clean up unreferenced files or import remote images. |
| Moderate comments | Review and reply to comments in the dashboard. VanBlog migrates existing Waline comments automatically. |

## Connect other tools

### Connect an AI client with MCP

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

An external client acts with the permissions of its API token. Set up approval rules in that client before allowing changes.

Use `GET /api/mcp` to check the available tools for your version. The current server provides 50, including draft editing, comment moderation and site settings.

### Help readers and search tools find posts

Supported browsers can use WebMCP to search posts and read the current article. Public posts are also available as Markdown at `/post/:id.md`. See the [guide to public feeds and search](https://vanblog.mereith.com/en/features/webmcp-geo) for `/llms.txt`, `/feed.json` and crawler settings.

### Install the deployment and theme guides for AI tools

Install both official skills (`vanblog-ops` for deployment/troubleshooting and `vanblog-theme-dev` for Theme Spec v2 & Hexo migration):

```bash
npx skills add Mereithhh/vanblog
```

See [skills/vanblog-ops/SKILL.md](skills/vanblog-ops/SKILL.md), [skills/vanblog-theme-dev/SKILL.md](skills/vanblog-theme-dev/SKILL.md), and the [Headless CMS & Hexo Bridge Guide](https://vanblog.mereith.com/en/features/headless-cms-hexo).

## Themes, plugins and custom frontends

- **Change the design.** Pick one of 15 multilingual themes under `/admin/site/theme`, customize CSS/headers/scripts, or move a theme between blogs with `.vbtheme.json`. Each theme has a distinct header. Research Folio groups papers, projects and notes by category. New blogs start with Studio; upgrades preserve your active theme.
- **Add features.** Enable a reading progress bar, image lightbox, article summary card, IndexNow ping or scheduled backups under `/admin/site/plugin`. Choose from 12 built-in plugins or run a custom sandboxed hook.
- **Keep your frontend.** Enable pure headless CMS mode under `/admin/site/setting?tab=cms` (or `VAN_BLOG_CMS_ONLY=true`), pull public posts from `/api/public/cms/export`, and trigger external rebuilds via webhook.

For local previews, run `pnpm build` and `pnpm preview:themes`, then open `dist/vanblog-preview.html` to compare themes across screen sizes in light and dark mode. Open `dist/vanblog-motion.html` to try the six animated themes. With Playwright Chromium installed, add `--screenshots` to generate gallery images under `dist/themes`.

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

See [Getting Started](https://vanblog.mereith.com/en/guide/get-started) and [Reverse Proxy Guide](https://vanblog.mereith.com/reference/reverse-proxy) for Nginx, Cloudflare, NAS and Kubernetes setups.

## FAQ

- [Back up your blog](https://vanblog.mereith.com/en/guide/backup)
- [Upgrade & Rollback Guide](https://vanblog.mereith.com/en/guide/update)
- [Comments and email notifications (Chinese)](https://vanblog.mereith.com/features/comment)
- [Reverse proxy and caching (Chinese)](https://vanblog.mereith.com/reference/reverse-proxy)
- [More questions (Chinese)](https://vanblog.mereith.com/faq/)

## Community Sites

These blogs use VanBlog. [Submit your blog](https://github.com/Mereithhh/vanblog/issues/new?template=add-website.yml) to share it here.

- [Mereith's Blog](https://www.mereith.com)
- [SnailBlog](https://blog.mldd521.com)
- [我本无罪的博客](https://blog.rnaan.com/)
- [青菜的杂货铺](https://211222.xyz)
- [花菜的博客](https://blog.huacai.one)
- [没想好的个人博客](https://blog.shizhuoran.top/)
- [周得水的小木屋 (极域)](https://zhoudeshui.top/)

## Community & Support

- [Documentation](https://vanblog.mereith.com/en/) · [Changelog](CHANGELOG.md) · [Development guide (Chinese)](https://vanblog.mereith.com/contribution)
- [GitHub Issues](https://github.com/Mereithhh/vanblog/issues/new/choose) · [QQ Group](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)

<p align="center">
  <img alt="Donate with WeChat Pay" src="img/wechat.jpg" width="200" />
  <img alt="Donate with Alipay" src="img/ali-pay.jpg" width="200" />
</p>

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=Mereithhh/vanblog&type=Date)](https://star-history.com/#Mereithhh/vanblog&Date)

## License

VanBlog is licensed under the [GNU General Public License v3.0](LICENSE).
