---
title: Get Started
icon: rocket
order: 1
---

# 🚀 Get Started in 30 Seconds

VanBlog v1.1 runs everything inside **one single ~171 MiB Docker container** — Backend API, Next.js 14 storefront, Admin Dashboard, Native Comments, Embedded SQLite (Drizzle ORM), MCP Server, and automatic HTTPS via Caddy.

## Option 1: One-Line Docker Quick Start (SQLite — Recommended)

```bash
docker run -d \
  --name vanblog \
  --restart unless-stopped \
  -p 80:80 \
  -e VAN_BLOG_DB_DRIVER=sqlite \
  -e TZ=UTC \
  -v $(pwd)/vanblog-data/static:/app/static \
  -v $(pwd)/vanblog-data/log:/var/log \
  -v $(pwd)/vanblog-data/caddy:/root/.config/caddy \
  -v $(pwd)/vanblog-data/db:/app/data \
  mereith/van-blog:latest
```

Then open `http://your-server-ip/admin` to complete the 1-minute initial setup!

> **Tip**: Switch the Admin Dashboard to English immediately using the language selector in the top-right corner of the Login page or sidebar, and set **Site Settings → Site Language (i18n)** to `English (en)` if you want English as your blog's default locale.

## Option 2: Docker Compose (SQLite)

```yaml
services:
  vanblog:
    image: mereith/van-blog:latest
    container_name: vanblog
    restart: always
    environment:
      TZ: UTC
      VAN_BLOG_DB_DRIVER: sqlite
      VAN_BLOG_SQLITE_PATH: /app/data/vanblog.db
    volumes:
      - ./data/static:/app/static
      - ./data/log:/var/log
      - ./data/caddy/config:/root/.config/caddy
      - ./data/caddy/data:/root/.local/share/caddy
      - ./data/db:/app/data
    ports:
      - "80:80"
      - "443:443"
```

## Upgrading from VanBlog v0.x (MongoDB)

Existing MongoDB users can upgrade in-place with **zero breaking changes**: simply update the image tag to `mereith/van-blog:latest` and keep your existing `VAN_BLOG_DATABASE_URL`. Legacy Waline comments will automatically migrate into VanBlog's native comment system!

## Next Steps

- 🎨 Browse the [Official Theme Marketplace](/en/marketplace/themes.html)
- 🧩 Explore the [Official Plugin Marketplace](/en/marketplace/plugins.html)
- 🤖 Connect Claude / Cursor via [AI & MCP Server](/en/features/ai-mcp.html)
- ⚡ Install the [Official VanBlog Agent Skill](/en/features/agent-skill.html)
