---
title: 插件系统
icon: plug
order: 3
---

想让图片能点开放大，或者让读者看到阅读进度？在后台打开「插件管理」（`/admin/site/plugin`），按需启用。新站已开启图片放大、预计阅读时间和阅读进度条。

[全部插件和默认状态](/marketplace/plugins)里也列出了公告、订阅入口、评论通知和定时备份。更新已有博客时，请以后台显示的开关为准。

## 编写插件

在「插件管理」里打开「安装自定义插件」。只运行了解来源和用途的代码。

- 想在文章底部增加订阅入口，可以使用 `articleBottomHtml`。也可以用 `headHtml` 或 `bodyEndHtml` 在页面头部或末尾添加内容。
- 想在操作完成后运行脚本，可选择 `afterCreateArticle`（发布文章）、`afterUpdateArticle`（更新文章）、`afterComment`（收到评论）或 `onBackup`（备份）。
- 手动导出完成或定时备份写入成功后，`onBackup` 提供来源 `source`（`manual` 或 `scheduled`）、文章数 `articleCount`、评论数 `commentCount` 和完成时间 `completedAt`，不发送备份内容。
- 需要跟随读者切换界面语言时，可读取 `window.__VANBLOG_LOCALE__`，监听 `vanblog:locale-change` 事件。
