<p align="center">
  <strong>English</strong> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog v2.2</h1>

<p align="center">
  <strong>Write, publish and answer comments on your own server.</strong><br/>
  Run one Docker container. Write in Markdown or rich text and keep your posts, images and comments with you.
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
  <a href="https://vanblog.mereith.com/en/marketplace/themes"><strong>🎨 Theme Marketplace (12)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/marketplace/plugins"><strong>🧩 Plugin Marketplace (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ Live Demo (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/en/features/agent-skill"><strong>⚡ Agent Skill</strong></a>
</p>

## Start here

- **Try the editor.** Open the [demo admin](https://blog-demo.mereith.com/admin/user/login) with `demo` for both username and password. Switch between source and rich text, then preview your post. The demo is public and some changes are disabled. Keep personal details out of it.
- **Host a blog.** Follow the [installation guide](https://vanblog.mereith.com/en/guide/get-started) and create an administrator at `/admin`. New sites use SQLite. Existing MongoDB sites can keep their database.
- **Choose a layout.** Try Terminal for short notes, Editorial for essays or Atelier for a portfolio. Switching themes leaves your posts intact.
- **Keep your Hexo site.** Use VanBlog to manage posts and images and [pull public content into Hexo](https://vanblog.mereith.com/en/features/headless-cms-hexo).

## Preview

### Admin and themes (v2.0 screenshots)

| Check traffic and recent posts | Preview a draft and review its title and summary |
| --- | --- |
| ![v2.0 Admin Dashboard](img/v2/v2-admin-dashboard.png) | ![v2.0 Dual-Mode Editor](img/v2/v2-admin-editor.png) |

| Default theme for new blogs | Switch themes in the admin |
| --- | --- |
| ![v2.0 Storefront Theme](img/v2/v2-storefront-studio.png) | ![v2.0 Theme Marketplace](img/v2/v2-admin-themes.png) |

## Everyday tasks

| Task | Where to start |
| --- | --- |
| Write a tutorial | Type `/` to insert tables, code or equations. Preview Markdown and Mermaid diagrams in the editor. |
| Recover a draft | Open revision history to restore a previous version. Export posts as a Markdown ZIP. |
| Manage images | Choose local or S3-compatible storage. Compress images, add watermarks or import remote images in the admin. |
| Moderate comments | Review and reply from the dashboard. Comments live in the same database as your posts. |

## Editing with AI and MCP

Connect an OpenAI-compatible service in settings to proofread a draft, shorten a paragraph, translate text or suggest a summary. The editor saves a revision before replacing your text.

To manage the blog from an MCP client such as Claude Code or Cursor, create an API token in the admin. Replace the domain and token below with your own.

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

The client can find posts, prepare drafts, organize tags and reply to comments. Keep the token private. A client with this token can also edit and delete posts.

### Optional setup and theme development tools

Install both sets of instructions for help with deployment, troubleshooting and porting Hexo themes.

```bash
npx skills add Mereithhh/vanblog
```

See [skills/vanblog-ops/SKILL.md](skills/vanblog-ops/SKILL.md), [skills/vanblog-theme-dev/SKILL.md](skills/vanblog-theme-dev/SKILL.md), and the [Headless CMS & Hexo Bridge Guide](https://vanblog.mereith.com/en/features/headless-cms-hexo).

## Themes, plugins and custom frontends

- **Change the design.** Pick one of 12 themes under `/admin/site/theme`, edit CSS or move a theme between blogs with a `.vbtheme.json` file. Each theme has its own navigation. Research Folio groups papers, projects and notes by category. New blogs start with Studio. Upgrades keep your active theme.
- **Add features.** Turn on a reading progress bar, photo lightbox or scheduled backups under `/admin/site/plugin`. Choose from 12 built-in plugins or write a custom hook.
- **Keep your frontend.** Enable CMS-only mode under `/admin/site/setting?tab=cms`. Pull public posts from `/api/public/cms/export` and use a webhook to trigger a rebuild.

For local previews, run `pnpm build` and `pnpm preview:themes`. Open `dist/vanblog-preview.html` to compare pages across screen sizes in light and dark mode. With Playwright Chromium installed, add `--screenshots` to generate gallery images under `dist/themes`.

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

Or use [docker-compose-sqlite.yml](docker-compose/docker-compose-sqlite.yml). Back up your database before upgrading. Existing MongoDB sites can migrate to SQLite with `node /app/cli/migrate.js`.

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
