---
name: vanblog-ops
description: Deploy, upgrade, migrate, troubleshoot, and operate self-hosted VanBlog instances (SQLite or MongoDB), including single-container Docker setup, reverse proxy cache bypass, Caddy HTTPS recovery, MongoDB+Waline to SQLite migration, and MCP Server (/api/mcp) blog automation. Use when managing or debugging any VanBlog blog server.
---

# VanBlog Ops & Automation Skill

VanBlog is a self-hosted AI-native blog. Use this guide to install or update it, move posts and comments, connect a model for VanBlog Agent, or give an external client access via MCP. Check the current version, database and volume mounts before making changes.

The built-in agent asks for approval by default before changing data. External clients act with the permissions of their API token. Configure approvals in the client.

## Quick Decision Tree

| Task | Procedure |
| --- | --- |
| Fresh deployment (recommended) | Use single-container **SQLite** mode (`VAN_BLOG_DATABASE_DRIVER=sqlite`), mounting `/app/data`, `/app/static`, `/var/log`. |
| Update a blog | Save drafts and back up the database and files. Check for updates in Settings. If installation is offered, expect a brief restart. Otherwise update the Docker image, keeping the same database and volumes. |
| Migrate MongoDB and Waline to SQLite | Follow section 2. Use a new file and verify the result before switching databases. |
| Reverse proxy / 502 / stale cache / HTTPS / forgotten password | Read `references/troubleshooting.md`. |
| Publish posts / manage comments via AI | Configure `/api/mcp` with an Admin API Token (`Authorization: Bearer <token>`) and read `references/mcp-workflows.md`. |

## 1. Single-Container SQLite Deployment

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

To migrate from MongoDB, back up both databases and pause writes first. Mount a persistent `/app/data` directory, set `MONGO_URI` to the source connection string in your local shell and choose a **new** target file. Adjust the Waline database name if needed.

```bash
docker exec vanblog node /app/cli/migrate.js \
  --from "${MONGO_URI:?Set MONGO_URI first}" \
  --waline-db waline \
  --to /app/data/migrated.db
```

Test the new file with `VAN_BLOG_DATABASE_DRIVER=sqlite` and `VAN_BLOG_SQLITE_PATH=/app/data/migrated.db`. Check posts, drafts, comments and uploads before switching over. Keep the original MongoDB data and settings for recovery.

## 3. Backups and recovery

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
  - For SQLite, use `sqlite3 .backup` or stop the blog and back up the mounted data directory. Save uploads and the deployment configuration separately.

## 4. Deep-Dive References

- Troubleshooting & reverse-proxy runbook: [references/troubleshooting.md](references/troubleshooting.md)
- MCP Server (`/api/mcp`) tools and publishing workflows: [references/mcp-workflows.md](references/mcp-workflows.md)
