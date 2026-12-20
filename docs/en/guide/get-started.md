---
title: Get Started
icon: rocket
order: 1
---

## Run a new blog with Docker

VanBlog can run in one container with SQLite. Mount the data and upload directories so that your content survives container replacement. If you already use MongoDB, keep your database connection and read the [update guide](./update.md).

```bash
docker run -d \
  --name vanblog \
  --restart unless-stopped \
  -p 80:80 \
  -e VAN_BLOG_DATABASE_DRIVER=sqlite \
  -e TZ=UTC \
  -v $(pwd)/vanblog-data/static:/app/static \
  -v $(pwd)/vanblog-data/log:/var/log \
  -v $(pwd)/vanblog-data/caddy:/root/.config/caddy \
  -v $(pwd)/vanblog-data/db:/app/data \
  mereith/van-blog:latest
```

Open `http://your-server-ip/admin` to name your blog and create an administrator account. Check the public URL, then preview a theme or skip this step. You’ll be signed in automatically. Try VanBlog AI with a sample sentence, connect your own model, or start writing. To restore a VanBlog JSON backup, choose **Restore a backup** on the first screen. If the URLs differ, the current site URL is selected by default. Choose **Use backup URL** to keep the old domain.

[Import existing posts](/en/advanced/migrate) to preview an export before creating drafts.

**Import MD as draft** opens the imported post in preview. Check the content, URL and tags before publishing.

> **Tip**: Switch the Admin Dashboard to English immediately using the language selector in the top-right corner of the Login page or sidebar, and set **Site Settings → Site Language (i18n)** to `English (en)` if you want English as your blog's default locale.

## Using Docker Compose with SQLite

```yaml
services:
  vanblog:
    image: mereith/van-blog:latest
    container_name: vanblog
    restart: always
    environment:
      TZ: UTC
      VAN_BLOG_DATABASE_DRIVER: sqlite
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

The setup script on the homepage uses a Compose configuration with MongoDB. Choose one of the examples above for a single container with SQLite.

## After installation

- [Write and preview your first post](/en/features/editor).
- [Choose a theme](/en/marketplace/themes) or [enable a plugin](/en/marketplace/plugins).
- [Set up VanBlog Agent](/en/features/ai-mcp) and ask it to save an outline as a draft.
- [Give your AI assistant a guide](/en/features/agent-skill) to maintaining VanBlog.
