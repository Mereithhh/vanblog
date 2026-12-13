---
name: vanblog-ops
description: Deploy, upgrade, migrate, troubleshoot, and operate self-hosted VanBlog v1.0+ instances (SQLite or MongoDB), including single-container Docker setup, reverse proxy cache bypass, Caddy HTTPS recovery, MongoDB+Waline to SQLite migration, and MCP Server (/api/mcp) blog automation. Use when managing or debugging any VanBlog blog server.
---

# VanBlog Ops & Automation Skill

Official Agent Skill for operating **VanBlog v1.0+** (`Mereithhh/vanblog`) — covering single-container SQLite deployment, MongoDB zero-downtime upgrades, Waline comment migration, production troubleshooting, and AI-driven publishing via the built-in MCP Server.

## Quick Decision Tree

| Task | Procedure |
| --- | --- |
| Fresh deployment (recommended) | Use single-container **SQLite** mode (`VAN_BLOG_DATABASE_DRIVER=sqlite`), mounting `/app/data`, `/app/static`, `/var/log`. |
| Upgrade from v0.54.x (MongoDB) | Pull `mereith/van-blog:latest` and restart with existing compose. VanBlog auto-detects `mongo:27017` and auto-migrates legacy Waline comments on first boot. |
| Migrate MongoDB + Waline -> SQLite | Run `docker exec -it vanblog node /app/cli/migrate.js --mongo <uri> --waline-db <db> --sqlite /app/data/vanblog.db`, then switch compose to SQLite. |
| Reverse proxy / 502 / stale cache / HTTPS / forgotten password | Read `references/troubleshooting.md`. |
| Publish posts / manage comments via AI | Configure `/api/mcp` with an Admin API Token (`Authorization: Bearer <token>`) and read `references/mcp-workflows.md`. |

## 1. Single-Container SQLite Deployment (30s)

```bash
docker run -d --name vanblog --restart unless-stopped \
  -p 80:80 -p 443:443 \
  -e EMAIL="you@example.com" \
  -e VAN_BLOG_DATABASE_DRIVER="sqlite" \
  -v $(pwd)/data/db:/app/data \
  -v $(pwd)/data/static:/app/static \
  -v $(pwd)/log:/var/log \
  mereith/van-blog:latest
```

Verify health:

```bash
curl -sf http://127.0.0.1/api/mcp | head -c 200
curl -sI http://127.0.0.1/admin/ | grep -i cache-control
```

## 2. Database Driver Selection & Migration

Startup priority in `packages/server/src/database/config.ts`:
1. `VAN_BLOG_DATABASE_DRIVER=sqlite` -> SQLite at `VAN_BLOG_SQLITE_PATH` (default `/app/data/vanblog.db`, WAL mode).
2. `VAN_BLOG_DATABASE_DRIVER=mongodb` or `VAN_BLOG_DATABASE_URL` set -> MongoDB.
3. Neither set -> probes `mongo:27017` (uses MongoDB if reachable for seamless legacy upgrades, otherwise defaults to embedded SQLite).

MongoDB -> SQLite one-command migration:

```bash
docker exec -it vanblog node /app/cli/migrate.js \
  --mongo "mongodb://user:pass@mongo:27017/vanBlog?authSource=admin" \
  --waline-db "waline" \
  --sqlite "/app/data/vanblog.db"
```

## 3. Essential Day-2 Operations

- **Reset stuck HTTPS redirect** (works in both SQLite & MongoDB):
  ```bash
  docker exec -it vanblog node /app/cli/resetHttps.js
  ```
- **Recover forgotten Admin password**:
  Read `/var/log/restore.key` inside container (regenerated on every restart) and visit `/admin/user/restore`.
- **Manual Waline comment import** (if auto-migration skipped or custom DB name):
  Open `/admin/site/comment` -> click **导入旧版 Waline 评论**, or `POST /api/admin/comment/migrate-waline`.
- **Backup & Export**:
  - Full JSON backup (includes comments): Admin -> System Settings -> Backup & Restore, or enable built-in `vanblog-auto-backup` plugin.
  - Export all articles as Front-Matter Markdown ZIP: `GET /api/admin/article/export/markdown-zip`.
  - SQLite cold backup: copy `/app/data/vanblog.db` (and `-wal`/`-shm` if live, or use `sqlite3 .backup`).

## 4. Deep-Dive References

- Troubleshooting & reverse-proxy runbook: [references/troubleshooting.md](references/troubleshooting.md)
- MCP Server (`/api/mcp`) 23 tools & agent publishing workflows: [references/mcp-workflows.md](references/mcp-workflows.md)
