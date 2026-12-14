---
title: 给 AI 助手安装操作指南
icon: wand-magic-sparkles
order: 2
---

想让 Codex 或 Claude Code 帮你搭博客、查问题或换主题？仓库里有两份给 AI 助手读的操作指南。安装后，可以这样提问。

- 「帮我在这台服务器上装 VanBlog。我只想用一个容器。」
- 「我用的是 MongoDB，想换成 SQLite。先告诉我怎么备份和检查旧评论。」
- 「后台看得到新文章，首页却没有。帮我查一下缓存。」
- 「我想把论文和项目放在首页，帮我挑一个合适的主题。」

## 安装指南

### 方式一：通过 `skills` CLI 安装（推荐）

```bash
npx skills add Mereithhh/vanblog
```

### 方式二：手动复制到你的 Agent Skills 目录

将仓库中的 [`skills/vanblog-ops`](https://github.com/Mereithhh/vanblog/tree/master/skills/vanblog-ops) 复制到助手的技能目录。制作主题时，把下面的 `vanblog-ops` 换成 `vanblog-theme-dev`：

```bash
git clone --depth 1 https://github.com/Mereithhh/vanblog.git /tmp/vanblog
cp -r /tmp/vanblog/skills/vanblog-ops ~/.agents/skills/vanblog-ops
# Claude Code 用户也可软链到 ~/.claude/skills/vanblog-ops
```

## 选哪一份

- [vanblog-ops](https://github.com/Mereithhh/vanblog/tree/master/skills/vanblog-ops) 介绍部署、更新、备份、找回密码和排查访问问题。
- [vanblog-theme-dev](https://github.com/Mereithhh/vanblog/tree/master/skills/vanblog-theme-dev) 介绍制作主题、检查手机排版和迁移 Hexo 主题。

如果想让外部助手直接查文章、保存草稿或回复评论，还需要[连接博客并授权](/features/ai-mcp)。
