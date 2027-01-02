<p align="center">
  <a href="README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <img src="img/logo.svg" alt="VanBlog" width="180" />
</p>

<h1 align="center">VanBlog</h1>

<p align="center">
  <strong>AI 时代的新博客（AI-Native Blog），开源、自托管。</strong><br/>
  让 AI 和你一起改稿，也让内置的 VanBlog Agent 帮你找旧文、整理标签、管理评论。
</p>

<p align="center">
  <a href="https://github.com/Mereithhh/vanblog/releases"><img src="https://img.shields.io/github/v/release/Mereithhh/vanblog?display_name=tag&color=2563eb" alt="Latest release" /></a>
  <a href="https://hub.docker.com/r/mereith/van-blog"><img src="https://img.shields.io/docker/pulls/mereith/van-blog?color=0ea5e9" alt="Docker pulls" /></a>
  <a href="https://github.com/Mereithhh/vanblog/stargazers"><img src="https://img.shields.io/github/stars/Mereithhh/vanblog?color=f59e0b" alt="GitHub stars" /></a>
  <a href="https://github.com/Mereithhh/vanblog/issues"><img src="https://img.shields.io/github/issues/Mereithhh/vanblog" alt="GitHub issues" /></a>
  <a href="https://github.com/Mereithhh/vanblog/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/Mereithhh/vanblog/release.yml?label=release" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL%20v3-yellow.svg" alt="GPL v3" /></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com"><strong>📖 中文文档</strong></a> ·
  <a href="https://vanblog.mereith.com/en/"><strong>🌍 English Docs</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/themes"><strong>🎨 主题市场 (15)</strong></a> ·
  <a href="https://vanblog.mereith.com/marketplace/plugins"><strong>🧩 插件市场 (12)</strong></a> ·
  <a href="https://blog-demo.mereith.com"><strong>✈️ 在线演示站 (demo / demo)</strong></a> ·
  <a href="https://vanblog.mereith.com/features/agent-skill"><strong>给 AI 安装操作指南</strong></a> ·
  <a href="https://www.mereith.com/post/203"><strong>✍️ v2 重启手记</strong></a>
</p>

<p align="center">
  <a href="https://vanblog.mereith.com/#try-writing"><picture><source media="(prefers-color-scheme: dark)" srcset="img/writing-zh-dark.gif" /><img src="img/writing-zh.gif" width="100%" alt="VanBlog AI 写作演示，选中一句，逐行比较精简建议，接受或撤销修改" /></picture></a><br/>
  <a href="https://vanblog.mereith.com/#try-writing"><strong>试试 AI 改稿 →</strong></a> · 预设示例，无需登录
</p>

## VanBlog 里的 AI 能做什么？

- **一起改稿。** 选中一段话，在浮动工具栏里点「精简」或「译英文」，逐行对照后再决定是否替换。保存草稿后，按 `⌘J` 或 `Ctrl+J` 打开 [VanBlog Agent](https://vanblog.mereith.com/features/ai-mcp) 继续讨论。
- **帮你管博客。** 问「哪些文章还没加标签？」让它先列出文章、建议标签。内置助手默认会在修改文章、发布或处理评论前请你确认。
- **从熟悉的工具写到博客。** 通过 MCP 把 Codex 或 Claude Code 接到 VanBlog，让它把代码改动写成更新说明，存进草稿箱。你也可以给内置助手接入自己的知识库。
- **让 AI 工具读到公开文章。** VanBlog 提供[公开文章目录和 Markdown 正文](https://vanblog.mereith.com/features/webmcp-geo)，读者可以用支持的 AI 工具查找和阅读文章。

模型可以选 DeepSeek、OpenAI、Anthropic 或本地运行的 Ollama。你也可以直接用 Markdown 或富文本写作，随时导出文章。已有自己的网站？可以把 VanBlog 当作[内容后台](https://vanblog.mereith.com/features/headless-cms-hexo)。

## 打开就能读

VanBlog 把公开文章预先生成静态 HTML，正文、公式和代码高亮随页面一起送达。读者可以直接开始阅读，手机上也能在站点脚本下载完之前打开菜单。只有在文章里用到 Mermaid 图表时，浏览器才会加载绘图库。

## 从第一篇文章开始

1. [体验后台](https://blog-demo.mereith.com/admin/user/login)。账号和密码都是 `demo`。演示站不能发布文章或调用模型。其他访客能看到草稿，请勿填写私人信息。
2. [搭建自己的博客](https://vanblog.mereith.com/guide/get-started)。新站用一个 Docker 容器就能运行，文章存放在服务器上的 SQLite 文件里。已有的 MongoDB 站点可以沿用原数据库。
3. [挑一套主题](https://vanblog.mereith.com/marketplace/themes)。15 套主题都能预览浅色和深色效果，其中 6 套可以在首页切换文章时播放动效。更新软件会保留你选的主题。

## 近期变化

**[v2.13.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.2)** 加固 `/static` 路径规范化校验与定时备份文件权限，阻止非规范路径访问私密备份、导出包及非图片上传文件（感谢 Mironshoh Davronov）。[查看更新日志](https://vanblog.mereith.com/changelog)

**[v2.13.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.1)** 后台、VanBlog Agent 和 MCP 搜索文章或草稿标题时，可以直接输入 `C++`、`Node.js` 或 `[basics]`，标点会按原文匹配。

**[v2.8.3](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.3)** 加固在线更新解包与静态文件删除的路径校验，拦截符号链接和越权路径（[#637](https://github.com/Mereithhh/vanblog/issues/637)）。

**[v2.8.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.2)** 把官网和演示站的更新提示移到导航上方，关闭后本版不再提示。演示站登录页会说明账号和草稿的可见范围。

**[v2.8.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.1)** 让正文和代码高亮随页面一起显示，手机菜单也能提早点开。[看看弱网下的实测](https://vanblog.mereith.com/blog/vanblog-2-8-1)。

**[v2.8.0](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.0)** 可以在主题编辑器里预览文章排版、设置侧栏，也能定时把公开 GitHub 仓库里的笔记同步为草稿。

[预览主题](https://vanblog.mereith.com/marketplace/themes) · [更新指南](https://vanblog.mereith.com/guide/update)

## 实际界面

### 在侧栏和全屏之间继续同一场对话

| 在大窗口里整理选题 | 边写边问，拖动分隔线就能调宽 |
| --- | --- |
| ![全屏对话](docs/public/assets/v2/agent-fullscreen-light.webp) | ![写作时在侧栏提问](docs/public/assets/v2/agent-split-editor-light.webp) |

### 写文章，看看读者会看到什么

| 写作时的分栏预览 | 读者看到的文章页 |
| --- | --- |
| ![左侧写 Markdown，右侧预览摘要、提示框和代码](docs/public/assets/v2/admin-editor-light.webp) | ![同一篇文章发布后的排版和章节目录](docs/public/assets/v2/article-reader-light.webp) |

### 日常管理

| 访问统计（示例数据） | 检查更新 |
| --- | --- |
| ![后台概览，展示示例数据](docs/public/assets/v2/admin-dashboard-light.webp) | ![从设置检查更新和选择下载线路](docs/public/assets/v2/admin-ota-update-light.webp) |

### 主题预览（[浏览全部 15 套](https://vanblog.mereith.com/marketplace/themes)）

| Studio，适合个人博客 | Research Folio，整理项目和研究笔记 |
| --- | --- |
| ![Studio 主题](docs/public/assets/themes/vanblog-v2-light.webp) | ![Research Folio 主题](docs/public/assets/themes/research-folio-light.webp) |

| Atelier Bento，用卡片展示作品 | Terminal Cyber，按时间排列技术笔记 |
| --- | --- |
| ![Atelier Bento 主题](docs/public/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber 主题](docs/public/assets/themes/terminal-cyber-dark.webp) |

## 写作与维护

| 想做的事 | 在哪里操作 |
| --- | --- |
| 写教程 | 在编辑器输入 `/` 插入表格、代码或公式，预览 Markdown、KaTeX 和 Mermaid 图。 |
| 找回旧稿 | 在历史版本中查看和恢复之前的内容。可将整站文章导出为带 Front Matter 的 Markdown ZIP。 |
| 管理图片 | 选择本地目录或 S3 兼容存储（R2 / S3 / MinIO / OSS），在后台压缩 WebP、添加水印、清理未引用图片或转存外链。 |
| 管理评论 | 在后台回复和审核读者评论。 |

## 连接其他工具

### 让外部 AI 工具访问你的博客（MCP）

如果想从 Claude Code、Cursor、Codex 等外部客户端直接操作博客，在后台创建 API Token，把下面的域名和令牌换成自己的：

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

外部客户端按 API 令牌的权限直接操作博客。需要逐次确认时，请在客户端配置审批。

用 `GET /api/mcp` 查看当前版本支持的工具。现有 50 个工具，可以改草稿、审核评论、调整站点设置等。

### 让读者和搜索工具找到文章

支持 WebMCP 的浏览器助手可以搜索文章、读取当前页面。公开文章也可以通过 `/post/:id.md` 获取 Markdown。关于 `/llms.txt`、`/feed.json` 和搜索引擎访问设置，见[文章索引与订阅](https://vanblog.mereith.com/features/webmcp-geo)。

### 给 AI 工具安装部署和主题开发指南

仓库提供两套可选的 Agent Skills（`vanblog-ops` 部署排障、`vanblog-theme-dev` 主题开发与 Hexo 迁移）：

```bash
npx skills add Mereithhh/vanblog
```

详见 [Agent Skill 指南](https://vanblog.mereith.com/features/agent-skill) 与 [Theme Engine v2 / Headless CMS / Hexo 桥接指南](https://vanblog.mereith.com/features/headless-cms-hexo)。

## 主题、插件与自定义前端

- **更换外观**。在 `/admin/site/theme` 选择 15 套内置多语言主题之一，或在线自定义 CSS、页头和脚本。每套主题都有独立的页头与导航布局。学术主页可按分类展示论文、项目和研究笔记。新站默认使用 Studio，老站升级保留原来的主题。支持通过 `.vbtheme.json` 在不同站点间导入导出主题。
- **增加功能**。在 `/admin/site/plugin` 按需启用阅读进度条、图片灯箱、文章导读卡、IndexNow 推送、定时备份等 12 款内置插件，或编写自定义钩子插件。
- **保留已有前端**。在 `/admin/site/setting?tab=cms` 开启纯 Headless CMS 模式（或设置 `VAN_BLOG_CMS_ONLY=true`），通过 `/api/public/cms/export` 获取公开内容，用 Webhook 通知外部前端重新构建。

本地开发时，先运行 `pnpm build`，再运行 `pnpm preview:themes`，打开 `dist/vanblog-preview.html` 即可离线对比明暗模式和不同屏幕宽度。打开 `dist/vanblog-motion.html` 可直接试用 6 套动态主题。安装 Playwright Chromium 后，加上 `--screenshots` 可在 `dist/themes` 生成主题市场预览图。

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

升级前先备份数据库、图片和部署配置。继续用 MongoDB 时，保留现有数据库连接和挂载目录，按[更新和恢复指南](https://vanblog.mereith.com/guide/update)更新镜像。想改用 SQLite，可按[迁移指南](https://vanblog.mereith.com/features/sqlite)导出文章和旧版 Waline 评论，核对数据后再切换。

### 使用管理脚本

```bash
curl -L https://vanblog.mereith.com/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

文档站不可达时，可使用 GitHub Raw 镜像：

```bash
curl -L https://raw.githubusercontent.com/Mereithhh/vanblog/master/scripts/vanblog.sh -o vanblog.sh && chmod +x vanblog.sh && ./vanblog.sh
```

更多部署方式（宝塔面板 / 群晖 NAS / Kubernetes / 反向代理）请查看：[快速上手](https://vanblog.mereith.com/guide/get-started) · [反代指南](https://vanblog.mereith.com/reference/reverse-proxy)。

## 常见问题

- [备份与迁移](https://vanblog.mereith.com/guide/backup) · [从 MongoDB 迁到 SQLite](https://vanblog.mereith.com/features/sqlite)
- [更新和恢复指南](https://vanblog.mereith.com/guide/update)
- [管理评论和邮件通知](https://vanblog.mereith.com/features/comment)
- [反代与缓存配置（Nginx / 宝塔 / Cloudflare）](https://vanblog.mereith.com/reference/reverse-proxy)
- [更多常见问题 FAQ](https://vanblog.mereith.com/faq/)

## 谁在使用

这些博客由 VanBlog 搭建。想展示自己的博客，可以[提交站点](https://github.com/Mereithhh/vanblog/issues/new?template=add-website.yml)。

- [Mereith's Blog](https://www.mereith.com)
- [SnailBlog](https://blog.mldd521.com)
- [我本无罪的博客](https://blog.rnaan.com/)
- [青菜的杂货铺](https://211222.xyz)
- [花菜的博客](https://blog.huacai.one)
- [没想好的个人博客](https://blog.shizhuoran.top/)
- [周得水的小木屋 (极域)](https://zhoudeshui.top/)

## 交流群与反馈

- **QQ 交流群**：[VanBlog 交流群](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)
- **问题反馈 / 需求建议**：[GitHub Issues](https://github.com/Mereithhh/vanblog/issues/new/choose)
- **开发指南**：[贡献与本地开发](https://vanblog.mereith.com/contribution) · [完整更新日志](CHANGELOG.md)

## 打赏与捐赠

如果觉得 VanBlog 对你有帮助，欢迎请作者喝杯咖啡！打赏时可备注名称，会陆续收录到下方列表。

<p align="center">
  <img alt="打赏-微信" src="img/wechat.jpg" width="200" />
  <img alt="打赏-支付宝" src="img/ali-pay.jpg" width="200" />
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

## 开源协议

VanBlog 基于 [GNU General Public License v3.0](LICENSE) 协议开源。
