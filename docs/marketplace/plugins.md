---
title: 插件市场
description: 查看默认开启的插件，按需添加公告、订阅入口、评论提醒和定时备份。
icon: plug
order: 2
---

在后台打开「插件管理」，可以单独开启、关闭或配置插件。下表列出新站的默认设置。

| 插件 | ID | 默认 | 用途 |
| --- | --- | --- | --- |
| 给搜索引擎的文章信息 | `vanblog-seo-jsonld` | 开 | 把标题、作者和发布时间写成搜索引擎能读取的格式（JSON-LD）。 |
| 预计阅读时间 | `vanblog-reading-time` | 开 | 在文章开头显示字数和读完大约需要的时间。 |
| 阅读进度条 | `vanblog-reading-progress` | 开 | 在页顶显示读到哪里了。可以调整颜色和粗细。 |
| 点击图片放大 | `vanblog-image-lightbox` | 开 | 点开正文图片查看大图。按 Esc 或点空白处关闭。 |
| 新窗口打开外部链接 | `vanblog-external-links` | 开 | 读者点开其他网站时，保留当前文章的阅读位置。 |
| 顶部公告 | `vanblog-announcement-bar` | 关 | 在页顶放一条读者可以关闭的通知，可分别填写中文和英文。 |
| 复制时附上出处 | `vanblog-copy-copyright` | 关 | 读者复制一段较长的文字时，在末尾附上原文链接。 |
| 文末订阅入口 | `vanblog-rss-footer` | 关 | 在文章末尾放上 RSS 或邮件订阅链接。 |
| 文章导读 | `vanblog-ai-summary-card` | 关 | 在文首显示可以收起的摘要和章节列表。 |
| 通知搜索引擎有新文章 | `vanblog-sitemap-ping` | 关 | 发布或修改文章后，通知支持 IndexNow 的搜索引擎。是否收录由搜索引擎决定。 |
| 定时备份 | `vanblog-auto-backup` | 关 | 每天备份站点数据，按设置保留最近几份备份。 |
| 新文章和评论通知 | `vanblog-webhook-notifier` | 关 | 发布文章或收到评论时，向指定的通知地址（Webhook）发送消息。 |

[下载完整清单](/marketplace/plugins.json)

## 新文章和评论通知

在「插件管理」找到「新文章和评论通知」，填写 Webhook 地址，选择要接收的事件，保存后打开插件开关。点卡片上的「测试 Webhook」会发送一条标有 `data.test: true` 的请求，不会创建文章或评论。

接收端需支持 HTTP POST 和 JSON。发文时 `event` 为 `afterCreateArticle`，文章信息在 `data.article`，不含正文和密码。新评论的 `event` 为 `afterComment`，留言在 `data.comment`。测试成功表示接收端返回了 2xx，若使用聊天机器人，还需确认它支持这种消息格式。垃圾评论不触发推送。请填写最终接收地址，仅支持同源的 307 或 308 跳转。

## 自定义插件

可以在页面里添加内容，也可以在收到留言或备份完成时运行脚本。安装前请检查代码。详见[编写插件](/features/plugin)。

希望收录到 VanBlog，可以附上源码和示例，[提交合并请求](https://github.com/Mereithhh/vanblog/pulls)。清单由内置配置生成，官网发布后才会更新。
