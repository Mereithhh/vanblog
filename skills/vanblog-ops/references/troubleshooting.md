# VanBlog Troubleshooting & Ops Runbook

## 1. Public Blog Returns 502 Bad Gateway

1. Inspect container logs: `docker logs --tail 100 vanblog`.
2. Check internal Caddy log: `docker exec vanblog cat /var/log/caddy.log | tail -n 30`.
3. **Common causes**:
   - `dial tcp 127.0.0.1:3001: connect: connection refused`: Next.js standalone bound to container hostname instead of `0.0.0.0`. Ensure image is `>= v1.0.0` (which sets `HOSTNAME=0.0.0.0`).
   - `dial tcp 127.0.0.1:3000: connect: connection refused`: NestJS server crashed on startup (usually invalid MongoDB URI or unwritable `/app/data` SQLite directory). Check `docker logs` for `Mongoose` / `SQLite` error.
   - Caddy failed to start: verify `caddy validate --config /app/caddy.json`.

## 2. Admin Panel Stuck on Old Version / Missing New Tabs After Upgrade

- `v1.0.1+` disables legacy PWA Service Workers, clears `CacheStorage`, sends `Cache-Control: private, no-store` on `/admin*` and `/api/admin*`, and auto-reloads when `/admin/asset-manifest.json` changes.
- If upgrading from `<= v0.54.0` behind **Cloudflare / Baota / Nginx**, ensure reverse proxy bypasses cache for `/admin*` and `/api/admin*`:
  ```nginx
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_no_cache 1;
  proxy_cache_bypass 1;
  ```
- In Cloudflare, add a Cache Rule to **Bypass cache** for URI Path starting with `/admin` or `/api/admin`.

## 3. Published Article Doesn't Show on Homepage (Stale Public HTML)

1. Trigger manual full ISR: Admin -> System Settings -> Advanced, or `POST /api/admin/isr` with admin token.
2. Check if reverse proxy (especially Baota `proxy.conf` with `proxy_cache cache_one`) is caching HTML pages; add `proxy_no_cache 1; proxy_cache_bypass 1;`.
3. Verify `curl -sI http://127.0.0.1/ | grep -i x-nextjs-cache`.

## 4. Locked Out After Enabling HTTPS Auto-Redirect

```bash
docker exec -it vanblog node /app/cli/resetHttps.js
docker restart vanblog
```

## 5. Forgotten Admin Password

```bash
docker exec vanblog cat /var/log/restore.key
```
Open `https://<your-domain>/admin/user/restore` and paste the recovery key.

## 6. Image Upload Rejected (HTTP 400) or S3 Storage Failures

- `v1.0.0+` validates decoded image bytes (PNG, JPEG, GIF, WebP, AVIF only; SVG/HTML uploads are rejected for security).
- For native S3 / Cloudflare R2 / MinIO / OSS: use the **Test S3 Connection** button under Admin -> System Settings -> Image Hosting; verify endpoint includes `https://`, bucket name, region (`auto` for R2), and `forcePathStyle` (enable for MinIO/RustFS).
