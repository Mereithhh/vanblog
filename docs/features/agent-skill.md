---
title: VanBlog Agent Skill（运维与排障技能包）
icon: wand-magic-sparkles
order: 2
---

除了内置 MCP Server，VanBlog 仓库还随附官方开源 **Agent Skill（`skills/vanblog-ops`）**，让 Claude Code、Codex、Antigravity、Cursor、OpenClaw 等 AI Agent 一步掌握 VanBlog 的**部署、升级、数据库迁移、反代排障、HTTPS 恢复与 MCP 写作全流程**。

<!-- more -->

## 为什么提供官方 Agent Skill？

很多自托管用户在遇到 Nginx/宝塔缓存、Cloudflare 后台卡旧版、HTTPS 重定向锁死、忘记密码或 MongoDB 迁 SQLite 时，往往需要翻半天文档和 Issue。

装上 **VanBlog Agent Skill** 后，你只需直接对自己的 AI Agent 说：
- 「帮我用单容器 SQLite 在这台服务器上部署一个 VanBlog」
- 「把我的老 VanBlog 从 MongoDB + Waline 无损迁移到 v1.0 SQLite」
- 「我发了新文章前台没刷新 / 后台一直加载旧版，帮我排查一下 Nginx 和容器日志」
- 「用 VanBlog MCP 把我刚写的这份 Markdown 润色后发到博客并置顶」

Agent 会自动按官方 Runbook 核对配置、执行安全命令并验证健康状态。

## 一键安装

### 方式一：通过 `skills` CLI 安装（推荐）

```bash
npx skills add Mereithhh/vanblog
```

### 方式二：手动复制到你的 Agent Skills 目录

将仓库中的 [`skills/vanblog-ops`](https://github.com/Mereithhh/vanblog/tree/master/skills/vanblog-ops) 复制到对应宿主目录即可生效：

```bash
git clone --depth 1 https://github.com/Mereithhh/vanblog.git /tmp/vanblog
cp -r /tmp/vanblog/skills/vanblog-ops ~/.agents/skills/vanblog-ops
# Claude Code 用户也可软链到 ~/.claude/skills/vanblog-ops
```

## 技能包涵盖内容

- **部署与升级**：单容器 SQLite 极速部署、MongoDB 兼容升级与驱动自动探测逻辑；
- **数据迁移与备份**：`node /app/cli/migrate.js`（MongoDB + Waline → SQLite）、SQLite 热备与全站 Markdown ZIP 导出；
- **生产排障 Runbook**：502 诊断、Caddy 日志检查、`resetHttps.js` 解除 HTTPS 死循环、`restore.key` 找回管理员密码、宝塔/Nginx/Cloudflare 防缓存规则、图床/S3 连通性排查；
- **MCP 自动化写作工作流**：配合 `/api/mcp` 的 23 个工具完成草稿、AI 润色、发布、评论回复与历史版本回滚闭环。
