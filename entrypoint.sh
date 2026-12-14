#!/bin/sh
echo "============================================="
echo "欢迎使用 VanBlog 博客系统"
echo "Github: https://github.com/mereithhh/vanblog"
echo "Version(Env): ${VAN_BLOG_VERSION}"
echo "============================================="

mkdir -p /app/runtime 2>/dev/null || true

# Resolve active admin bundle via state.json (no symlink required inside /app/data for SMB/NTFS/NAS)
ADMIN_TARGET="/app/admin"
if [ "${VAN_BLOG_DISABLE_OTA}" != "true" ] && [ -f /app/data/ota/state.json ]; then
  OTA_ADMIN=$(node -e '
    const fs = require("node:fs");
    const path = require("node:path");
    try {
      const st = JSON.parse(fs.readFileSync("/app/data/ota/state.json", "utf8"));
      if (st.activeSource === "ota" && st.activeVersion) {
        const dir = path.join("/app/data/ota/releases", st.activeVersion, "admin");
        if (fs.existsSync(path.join(dir, "index.html"))) process.stdout.write(dir);
      }
    } catch {}
  ' 2>/dev/null || true)
  if [ -n "${OTA_ADMIN}" ]; then
    ADMIN_TARGET="${OTA_ADMIN}"
  fi
fi
ln -sfn "${ADMIN_TARGET}" /app/runtime/admin 2>/dev/null || true

sed "s/VAN_BLOG_EMAIL/${EMAIL}/g" /app/caddyTemplate.json >/app/caddy.json
caddy start --config /app/caddy.json

node start.js
