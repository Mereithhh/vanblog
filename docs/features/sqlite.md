---
title: 嵌入式 SQLite 与数据库迁移
icon: database
order: 4
---

VanBlog `v1.0.0` 重构了服务端数据访问层，引入 **Drizzle ORM + `better-sqlite3`**，开箱支持 **嵌入式 SQLite 单容器零外部数据库部署**，同时 **100% 保持对 MongoDB 的无缝兼容**。

<!-- more -->

## 驱动自动探测策略

服务端启动时按以下优先级决定数据库驱动：

1. 若显式设置 `VAN_BLOG_DATABASE_DRIVER=sqlite` → 使用嵌入式 SQLite（默认路径 `/app/data/vanblog.db`，开启 WAL 模式）；
2. 若显式设置 `VAN_BLOG_DATABASE_DRIVER=mongodb` 或配置了 `VAN_BLOG_DATABASE_URL` → 使用 MongoDB；
3. 若均未显式配置 → 自动探测内网 `mongo:27017`：
   - 探测到现有 MongoDB（老版本 `docker-compose.yml`）：自动走 MongoDB，**零修改无缝升级**；
   - 未探测到 MongoDB（新用户单容器启动）：自动切换为嵌入式 SQLite，开箱即用！

## 单容器 SQLite 极速部署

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

或者使用仓库根目录提供的 [`docker-compose/docker-compose-sqlite.yml`](https://github.com/Mereithhh/vanblog/blob/master/docker-compose/docker-compose-sqlite.yml)。

## 从 MongoDB（含旧版 Waline）一键迁移至 SQLite

容器内自带官方迁移脚本 `/app/cli/migrate.js`，可将原有 MongoDB 中的全部文章、草稿、分类、标签、配置、图床记录、访客统计以及旧版 Waline 评论无损迁移至单个 SQLite 文件：

```bash
docker exec -it vanblog node /app/cli/migrate.js \
  --mongo "mongodb://user:pass@mongo:27017/vanBlog?authSource=admin" \
  --waline-db "waline" \
  --sqlite "/app/data/vanblog.db"
```

迁移完成后，只需将部署文件切换为 `VAN_BLOG_DATABASE_DRIVER=sqlite` 并挂载 `/app/data` 即可彻底下线 MongoDB，大幅节省服务器内存占用！
