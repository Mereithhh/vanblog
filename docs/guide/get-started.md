---
title: 快速上手
icon: lightbulb
order: 1
---

第一次搭博客，可以用下面的 Docker 命令。已有站点请先看[更新指南](./update.md)，保留原来的数据库和数据目录。

<!-- @include: @/info.snippet.md -->

## 在一个容器里运行博客

需要一台已经安装 Docker 的服务器。这个示例使用 SQLite，文章和设置保存在挂载目录里，不用单独安装数据库。请把邮箱换成自己的，确保 80 和 443 端口可用。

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

也可查看 [嵌入式 SQLite 与 MongoDB 迁移指南](/features/sqlite.md) 或使用仓库内的 `docker-compose/docker-compose-sqlite.yml`。使用 MongoDB 的站点可以继续用原数据库，更新前请核对挂载目录和连接配置。

## 安装好以后

在后台给博客起名、创建管理员账号，选择主题后会自动登录。你可以先用例句体验 VanBlog AI，或直接写第一篇文章。[接入模型](/features/ai-mcp)后，试着对 VanBlog Agent 说「我想写一篇周末散步的游记，请列一份提纲，存为草稿」。确认保存后，就能在[编辑器](/features/editor)里接着写。

## 其他部署方式

安装脚本默认使用带 MongoDB 的部署配置。如果只想运行一个容器，使用上面的 SQLite 示例。

:::: tabs#deploy

@tab 脚本

<!-- @include: ./script.snippet.md -->

@tab docker

<!-- @include: ./docker.snippet.md -->

@tab kubernetes

<!-- @include: ./kubernetes.snippet.md -->

@tab 宝塔面板

<!-- @include: ./bt-panel.snippet.md -->

@tab 群晖 NAS

<!-- @include: ./dsm.snippet.md -->

@tab 直接部署

<!-- @include: ./direct.snippet.md -->

::::
