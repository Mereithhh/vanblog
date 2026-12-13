<p align="center">
  <a href="README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <img src="/img/logo.svg" alt="VanBlog" style="width: 180px" />
</p>

<h1 align="center">VanBlog v2.2</h1>

<p align="center">
  <strong>在自己的服务器上写博客、发照片、回评论。</strong><br/>
  一个 Docker 容器就能启动。用 Markdown 或富文本写作，文章、图片和评论都由你保管。
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml/badge.svg" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL%20v3-yellow.svg" alt="GPL v3" /></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com"><strong>📖 中文文档</strong></a> ·
  <a href="https://vanblog.mereith.com/en/"><strong>🌍 English Docs</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/themes"><strong>🎨 主题市场 (12)</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/plugins"><strong>🧩 插件市场 (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ 在线演示站 (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/features/agent-skill"><strong>⚡ 官方 Agent Skill</strong></a>
</p>

## 从这里开始

- **先试写一篇**。打开[演示后台](https://blog-demo.mereith.com/admin/user/login)，用户名和密码都是 `demo`。试试在源码和富文本之间切换，再查看手机上的阅读效果。演示环境公开共享，部分保存操作已关闭，请勿填写私人信息。
- **搭建自己的站点**。按[部署指南](https://vanblog.mereith.com/guide/get-started)启动容器，打开 `/admin` 创建管理员。新站默认使用 SQLite，已有 MongoDB 站点可以继续使用原数据库。
- **选一种阅读方式**。技术笔记可以试试 Terminal，长文可以试试书卷阅读，作品集可以试试 Atelier。切换主题不会改写文章。
- **已有 Hexo 站点**。保留自己的前端，在 VanBlog 里管理文章和图片，用 [Hexo 桥接工具](https://vanblog.mereith.com/features/headless-cms-hexo)拉取公开内容。

## 预览图

### 后台与主题（v2.0 截图）

| 查看访问量和最近文章 | 边写边预览，检查标题和摘要 |
| --- | --- |
| ![v2.0 仪表盘](/img/v2/v2-admin-dashboard.png) | ![v2.0 双模式编辑器](/img/v2/v2-admin-editor.png) |

| 新站默认主题 `vanblog-v2` | 在后台切换主题 |
| --- | --- |
| ![v2.0 前台主题](/img/v2/v2-storefront-studio.png) | ![v2.0 主题市场](/img/v2/v2-admin-themes.png) |

## 写作与维护

| 想做的事 | 在哪里操作 |
| --- | --- |
| 写教程 | 在编辑器输入 `/` 插入表格、代码或公式，预览 Markdown 和 Mermaid 图。 |
| 找回旧稿 | 在历史版本中查看和恢复之前的内容。可将文章导出为 Markdown ZIP。 |
| 管理图片 | 选择本地目录或 S3 兼容存储，在后台压缩图片、添加水印或转存外链。 |
| 管理评论 | 在后台回复和审核评论。评论与文章共用站点数据库。 |

## 编辑器里的 AI 助手与 MCP

在后台的「系统设置 → AI 助手 & MCP」填入兼容 OpenAI 的接口，即可在编辑器中检查错字、精简段落、翻译或生成摘要。替换正文前，系统会自动保存一个历史版本。

如果想从 Claude Code、Cursor 等客户端管理文章，在后台创建 API Token，把下面的域名和令牌换成自己的。

```json
{
  "mcpServers": {
    "vanblog": {
      "type": "http",
      "url": "https://your-blog.com/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_VANBLOG_API_TOKEN"
      }
    }
  }
}
```

你可以让客户端查找旧文、创建草稿、整理标签或回复评论。请保管好令牌，拥有它的客户端也能修改和删除文章。详见 [MCP 接入指南](https://vanblog.mereith.com/features/ai-mcp.html)。

### 部署与主题开发

仓库提供两套可选的助手指令，分别用于部署排障、主题开发与 Hexo 迁移。使用以下命令安装。

```bash
npx skills add Mereithhh/vanblog
```

详见 [Agent Skill 指南](https://vanblog.mereith.com/features/agent-skill) 与 [Theme Engine v2 / Headless CMS / Hexo 桥接指南](https://vanblog.mereith.com/features/headless-cms-hexo)。

## 主题、插件与自定义前端

- **更换外观**。在 `/admin/site/theme` 选择 12 套内置主题之一，或修改 CSS、页头和脚本。每套主题有独立的导航布局。学术主页可按分类展示论文、项目和研究笔记。新站默认使用 Studio，升级保留原来的主题。用 `.vbtheme.json` 把一套主题带到另一台服务器。
- **增加功能**。在 `/admin/site/plugin` 按需启用阅读进度条、图片灯箱、定时备份等 12 款插件。自定义插件可接收发布事件。
- **保留已有前端**。在 `/admin/site/setting?tab=cms` 开启纯 CMS 模式，通过 `/api/public/cms/export` 获取公开内容，用 Webhook 通知前端重新构建。

本地开发时，先运行 `pnpm build`，再运行 `pnpm preview:themes`，打开 `dist/vanblog-preview.html` 即可离线对比明暗模式和不同屏幕宽度。安装 Playwright Chromium 后，加上 `--screenshots` 可在 `dist/themes` 生成主题市场预览图。

## 用 Docker 部署

### 新站使用 SQLite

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

也可使用 [docker-compose-sqlite.yml](docker-compose/docker-compose-sqlite.yml)。

### 已有 MongoDB 站点

升级前先备份数据库、图片和部署配置。继续用 MongoDB 时，保留现有数据库连接和挂载目录，按[升级与回滚指南](https://vanblog.mereith.com/guide/update.html)更新镜像。想改用 SQLite，可按[迁移指南](https://vanblog.mereith.com/features/sqlite.html)导出文章和旧版 Waline 评论，核对数据后再切换。

### 使用管理脚本

```bash
curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

文档站不可达时，可使用 GitHub Raw 镜像：

```bash
curl -L https://raw.githubusercontent.com/Mereithhh/vanblog/master/scripts/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

更多部署方式（宝塔面板 / 群晖 NAS / Kubernetes / 反向代理）请查看：[快速上手](https://vanblog.mereith.com/guide/get-started.html) · [反代指南](https://vanblog.mereith.com/reference/reverse-proxy.html)。

## 常见问题

> - [备份与迁移（含 MongoDB → SQLite）](https://vanblog.mereith.com/guide/backup.html)
> - [升级与回滚指南](https://vanblog.mereith.com/guide/update.html)
> - [原生内置评论与邮件通知配置](https://vanblog.mereith.com/features/comment.html)
> - [反代与缓存绕过配置（Nginx / 宝塔 / Cloudflare）](https://vanblog.mereith.com/reference/reverse-proxy.html)
> - [更多常见问题 FAQ](https://vanblog.mereith.com/faq/)

## 谁在使用

以下站点均经 2026-12 实测可正常访问。欢迎提 [样例提交 Issue](https://github.com/Mereithhh/vanblog/issues/new/choose) 把你的博客加进来！

- [Mereith's Blog](https://www.mereith.com)
- [oldmoon](https://www.oldmoon.top/)
- [SnailBlog](https://blog.mldd521.com)
- [我本无罪的博客](https://blog.rnaan.com/)
- [青菜的杂货铺](https://211222.xyz)
- [花菜的博客](https://blog.huacai.one)
- [没想好的个人博客](https://blog.shizhuoran.top/)
- [Zelda110's Blog](https://blog.zelda-110.link/)
- [周得水的小木屋 (极域)](https://zhoudeshui.top/)
- [落花博客](https://blog.brightweb.top)

## 交流群与反馈

- **QQ 交流群**：[VanBlog 交流群](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)
- **问题反馈 / 需求建议**：[GitHub Issues](https://github.com/Mereithhh/vanblog/issues/new/choose)
- **开发指南**：[贡献与本地开发](https://vanblog.mereith.com/contribution.html) · [完整更新日志](CHANGELOG.md)

## 打赏与捐赠

如果觉得 VanBlog 对你有帮助，欢迎请作者喝杯咖啡！打赏时可备注名称，会陆续收录到下方列表。

<p align="center">
  <img alt="打赏-微信" src="/img/wechat.jpg" style="width: 200px;margin-right: 4px;" />
  <img alt="打赏-支付宝" src="/img/ali-pay.jpg" style="width: 200px" />
</p>

| 捐赠者 | 捐赠金额 | 捐赠日期 |
| --- | --- | --- |
| Sirit | 6.66 元 | 2022-09-01 |
| jingcheng | 100 元 | 2022-09-06 |
| mosuzi | 100 元 | 2022-09-08 |
| ym679 | 20 元 | 2022-09-08 |
| wangcw | 100 元 | 2022-09-13 |
| ziva | 8.80 元 | 2022-09-15 |
| Velen | 50 元 | 2022-09-18 |
| pcz | 50 元 | 2022-10-19 |
| fanyang | 100 元 | 2025-06-12 |

## Star 趋势图

[![Star History Chart](https://api.star-history.com/svg?repos=Mereithhh/vanblog&type=Date)](https://star-history.com/#Mereithhh/vanblog&Date)

## Lighthouse

<p align="center">
  <img src="/img/lighthouse.png" alt="Lighthouse" style="width: 400px" />
</p>
