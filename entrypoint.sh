#!/bin/sh
echo "============================================="
echo "欢迎使用 VanBlog 博客系统"
echo "Github: https://github.com/mereithhh/vanblog"
echo "Version(Env): ${VAN_BLOG_VERSION}"
echo "============================================="

mkdir -p /app/runtime
if [ "${VAN_BLOG_DISABLE_OTA}" != "true" ] && [ -f /app/data/ota/current/admin/index.html ]; then
  ln -sfn /app/data/ota/current/admin /app/runtime/admin
else
  ln -sfn /app/admin /app/runtime/admin
fi

sed "s/VAN_BLOG_EMAIL/${EMAIL}/g" /app/caddyTemplate.json >/app/caddy.json
caddy start --config /app/caddy.json

node start.js
