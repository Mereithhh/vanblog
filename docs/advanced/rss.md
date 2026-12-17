---
title: RSS
icon: rss
---

读者可以订阅博客，在阅读器中查看新文章。VanBlog 会自动生成订阅源。

<!-- more -->

## 订阅博客

在浏览器中打开博客的 `/feed.xml` 或 `/atom.xml`，预览文章列表。复制页面上的完整地址，粘贴到阅读器的「添加订阅」中。已有订阅无需更改。

| 地址（以 blog.example.com 为例） | 格式 |
| --- | --- |
| `https://blog.example.com/feed.xml` | RSS 2.0 |
| `https://blog.example.com/atom.xml` | Atom 1.0 |
| `https://blog.example.com/feed.json` | JSON Feed 1.1 |

## 预览和下载

直接打开 `/sitemap.xml` 可以查看[站点地图](./seo.md#sitemap)中的链接。点击预览页上的「下载 XML」即可保存原文件。

RSS、Atom 和站点地图的 XML 都附带 XSL 样式表。VanBlog 识别到浏览器直接打开页面时，会提供相同的 HTML 预览，兼容没有 XSL 转换功能的浏览器。阅读器和爬虫通常会收到 XML。需要明确请求原文件时，可在地址后加 `?raw=1`，例如 `/feed.xml?raw=1`。

## 阅读体验

导航栏右上角会默认出现 `RSS` 按钮。您可以在后台的 `布局设置` 中关闭此按钮。

VanBlog 包含后端 Markdown 渲染器，因此你可以在支持 HTML 内容的 RSS 阅读器上获得与网页相近的体验。

您可以用喜欢的阅读器来浏览和阅读 RSS：

![Feedbro Reader 浏览效果](https://www.mereith.com/static/img/bf84404095bdcf8c4a186e0bb1e48429.clipboard-2022-09-04.png)

![irreader 阅读效果](https://www.mereith.com/static/img/4b1ab8a59a5b6f0d28eef449db64cbfa.clipboard-2022-09-04.png)

::: note

RSS 订阅中的 HTML 暂不支持 mermaid 图表。(如果您有好的解决方案请联系我)

:::

## 信息生成

- 作者邮箱优先使用评论设置中的单个作者邮箱。如设置了多个通知收件人或未填写，则使用启动时传入的 `EMAIL` 环境变量。

- 图标:

  订阅中的 `favicon` 和 `images` 属性的优先级如下：

  ![图标/图片优先级](https://www.mereith.com/static/img/27f6636bfe5a53cf51544ab8affd6961.clipboard-2022-09-04.png)

- 摘要

  订阅中每篇文章的 `description` 字段取自文章摘要（即每篇文章 `<!-- more -->` 前面的部分）。

  如果没有 `<!-- more -->`，则会提取全文。
