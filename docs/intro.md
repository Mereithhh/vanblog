---
title: 介绍
icon: circle-info
order: 1
---

VanBlog 是开源、自托管的 **AI 时代的新博客（AI-Native Blog）**。在编辑器里，选中一段话就能逐行比较 AI 改稿。打开 [VanBlog Agent](/features/ai-mcp)，还能让它查旧文、存草稿、处理评论。它默认会在修改前请你确认。

## 从一篇旧文出发

1. 问「阅读量最高的三篇文章是哪几篇？」让助手从你站点的访问记录里查。
2. 选一篇，请它读原文，列出三个值得展开的新问题。看过之后，让它把其中一个写成提纲，存为草稿。
3. 到[编辑器](/features/editor)里补上自己的经验，逐行看修改建议，再决定何时发布。读者可以从订阅源收到新文章，AI 工具可以从[公开目录](/features/webmcp-geo)找到原文。

<!-- @include: @/info.snippet.md -->

## 从写第一篇文章开始

- 用[编辑器](/features/editor)写一篇游记，可以直接拖入照片。写技术文章时，也能预览代码、表格、公式和流程图。
- 接入自己常用的 [AI 服务](/features/ai-mcp)后，选中一段话让它改短一点。你可以比较两个版本，再决定要不要替换。
- 从 [12 套主题](/marketplace/themes)中挑一种版式，按需开启[阅读进度、订阅和定时备份](/marketplace/plugins)。
- [部署新博客](/guide/get-started)只需一个 Docker 容器。已有的 MongoDB 站点可以保留原来的数据库。日后可以在后台[检查更新](/guide/update)。

## 写作和阅读

[用一篇游记试试新版编辑器](/blog/vanblog-2-6)。点 `more` 就能设置首页摘要，给一段文字加上带标题的提示框，还能直接复制图片。读者可以用手机目录跳转，放大照片，复制代码。

![编辑一篇图文随笔](/assets/v2/admin-editor-light.webp)

![同一篇文章在博客里的样子](/assets/v2/article-reader-light.webp)

## 初衷

从大学以来，用过各种各样的博客系统，有一个感觉就是都比较 `分离`、`折腾` 和 `不优雅`。

`分离` 是因为很多方案需要很多部件才能一起工作，比如 `hexo` 这种本身没有后台，我必须得用别的编辑器才能写文章，还需要一些工具和方案在构建后把他部署下去。比如我想上传图片还要搞个图床，想统计访客还要单独对接其他的系统。

`折腾` 是因为很多方案很 `依赖主题`，我不是说主题不好，但是太折腾了，而且很多主题花里胡哨的，搞得前台加载速度很慢卡了吧唧的。另外还要折腾图床啊，编辑器啊，优化啊之类的。

`不优雅` 是因为很多主题都没有 `暗色模式`！或者说有了也不能 `自动切换`。另外博客后台我就没见过支持暗色模式还能自动切换的，这让我黑天写博客很难受。另外我也没见过哪个后台 `能把移动端做好的`，都显示多少有点问题。前台响应式有问题的也不少。还有就是图片不能一键上传到图床，也不能剪切板上传，这让我不是很想放图片。

所以就自己写了一个。核心是想搞一个一站式的，能把 `写博客本身` 这件事的体验做到极致的系统。

## 反馈和参与

到 [GitHub](https://github.com/Mereithhh/vanblog/issues/new/choose) 报告问题或提建议。告诉我你当时想做什么、点了哪里、实际发生了什么。截图里记得遮住私人信息。也可以从后台和编辑器直接打开反馈入口。

## 交流群

- [VanBlog 交流群](https://jq.qq.com/?_wv=1027&k=5NRyK2Sw)

## 打赏

如果你觉得本项目还不错，欢迎打赏。您的支持就是我最大的动力！

::: center

![打赏-微信](./assets/wechat.jpg =200x) ![打赏-支付宝](./assets/alipay.jpg =200x)

:::

## 捐赠信息

PS: 不好意思中间有段时间没管，有些记录找不到了，后续有时间补上。

| 捐赠者    | 捐赠金额 | 捐赠日期   |
| --------- | -------- | ---------- |
| Sirit     | 6.66 元  | 2022-09-01 |
| jingcheng | 100 元   | 2022-09-06 |
| mosuzi    | 100 元   | 2022-09-08 |
| ym679     | 20 元    | 2022-09-08 |
| wangcw    | 100 元   | 2022-09-13 |
| ziva      | 8.80 元  | 2022-09-15 |
| Velen     | 50 元    | 2022-09-18 |
| pcz       | 50 元    | 2022-10-19 |
| fanyang   | 100 元    | 2025-06-12 |

::: note

打赏时请备注捐赠者，如有遗漏请联系我添加。（有时候消息多可能会漏掉，十分抱歉）

:::

## 谁在使用

这些博客由 VanBlog 搭建。想展示自己的博客，可以[提交站点](https://github.com/Mereithhh/vanblog/issues/new?template=add-website.yml)。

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
