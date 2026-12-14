---
title: 嵌入式 SQLite 与数据库迁移
icon: database
order: 4
---

新站可以用 SQLite 把文章和设置保存在一个文件里，省去单独运行数据库的步骤。已经用 MongoDB 的站点可以继续用原来的数据库。升级 VanBlog 无需迁移数据。

<!-- more -->

## 驱动自动探测策略

服务端启动时按以下优先级决定数据库驱动：

1. 若显式设置 `VAN_BLOG_DATABASE_DRIVER=sqlite` → 使用嵌入式 SQLite（默认路径 `/app/data/vanblog.db`，开启 WAL 模式）；
2. 若显式设置 `VAN_BLOG_DATABASE_DRIVER=mongodb` 或配置了 `VAN_BLOG_DATABASE_URL` → 使用 MongoDB；
3. 若均未显式配置 → 自动探测内网 `mongo:27017`：
   - 探测到现有 MongoDB（老版本 `docker-compose.yml`）：自动走 MongoDB；
   - 未探测到 MongoDB（新用户单容器启动）：自动切换为嵌入式 SQLite。

## 单容器 SQLite 部署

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

## 从 MongoDB 迁到 SQLite

先[备份数据库、图片和部署配置](/guide/backup)，暂停写入。确认 `/app/data` 已挂载到持久目录，目标文件还不存在。在本机终端设置环境变量 `MONGO_URI` 指向原来的 MongoDB。下例的容器名是 `vanblog`，旧评论库名是 `waline`，请按实际情况替换。

```bash
docker exec vanblog node /app/cli/migrate.js \
  --from "${MONGO_URI:?请先设置 MONGO_URI}" \
  --waline-db waline \
  --to /app/data/migrated.db
```

用独立测试站点挂载新文件，设置 `VAN_BLOG_DATABASE_DRIVER=sqlite` 和 `VAN_BLOG_SQLITE_PATH=/app/data/migrated.db`。核对文章、草稿、评论和图片后再切换正式站点，保留原数据库和配置以便恢复。
