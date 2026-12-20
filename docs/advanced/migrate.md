---
title: 从其他博客迁入 VanBlog
description: 从 WordPress、Ghost、Hexo、Hugo、Jekyll 或订阅源导入文章，检查图片和旧网址。
---

先留好旧站的数据库和图片备份，等新站验收完成再停旧站。已有 VanBlog 的整站备份，请用[备份与恢复](/guide/backup)。下面的向导只迁文章，不搬账号、评论、主题或独立页面。Waline 评论请走[评论管理](/features/comment)。

## 从哪里开始

1. 安装完成后选「导入已有文章」，或到后台「文章管理 → 迁移博客」。先选一个包含图片、代码和旧链接的小样本。
2. 选择文件。VanBlog 在浏览器里解析文件，读取本站文章和草稿列表核对标题与网址。展开标题看正文，点「需检查」集中看异常。**勾选按整批生效，搜索和翻页不会清空已有选择。**
3. 点「保存为新草稿」。只上传所选文章用到的本地图片，只创建草稿。**上传的图片可以公开访问**，请先移除敏感图片。外链图片不会自动下载，停旧站前要另外转存。
4. 点「查看草稿」核对第一篇，再迁其余文章。下载报告后再关闭窗口。报告列出来源、标题、草稿编号、拟用路径和问题，不含正文，仍请妥善保存。

## WordPress

在旧站后台「工具 → 导出」[下载 WXR 文件](https://wordpress.org/documentation/article/tools-export-screen/)。选「文章」可以按范围分批。想找回特色图片链接，优先选「全部内容」，这样文件里才可能包含对应的附件记录。

选择 `.xml` 后，向导提取文章、首个分类、标签、发布时间、路径名和可匹配的封面，把 HTML 转为 Markdown，保留 `<!-- more -->` 摘要标记。页面和附件不会单独建稿。检查短代码、相册、表格和嵌入视频，插件的显示效果需要手动还原。

## Ghost

从 [Ghost 后台导出内容](https://ghost.org/help/exports/)，解压后选内容 JSON。**选文件前**先填旧站地址，如 `https://blog.example.com`，让向导补全 `__GHOST_URL__` 和 HTML 里的相对图片地址。

向导读取[文章和标签关联](https://docs.ghost.org/migration/custom)，优先用 Markdown，其次用 HTML。只有纯文本时默认不选。只有 Lexical 或 Mobiledoc 编辑器数据、没有可用正文时，请先转成 Markdown 或 HTML。会员文章需要重新设置访问权限。

## Hexo、Hugo、Jekyll 和其他 Markdown 博客

从 [Hexo](https://hexo.io/docs/front-matter) 的 `source/_posts`、[Hugo](https://gohugo.io/content-management/front-matter/) 的 `content/posts` 或 [Jekyll](https://jekyllrb.com/docs/posts/) 的 `_posts` 取源文件。只打包文章和要用的图片，保持相对路径，不要打包生成的网站或整个仓库。

```text
旅行/
  海边.md
  图/日落.jpg
```

`海边.md` 开头可以这样写：

```markdown
---
title: 海边
date: 2024-04-03T08:00:00+08:00
categories: [旅行]
tags: [日落, 摄影]
slug: sunset
cover: ./图/日落.jpg
---

![日落](./图/日落.jpg)
```

也支持用 `+++` 包围的 TOML 文件头。分类取第一个，支持 `lastmod`、`updated`、`hidden` 和 `comments: false`。Hugo 的 `_index.md` 会跳过。Jekyll 的 `2024-04-03-sunset.md` 可补齐缺失的日期和路径名。请检查模板标签和短代码。

ZIP 最多 200 个 Markdown 文件、共 1000 个文件，压缩后 50 MB、解压后 100 MB、单文件 15 MB。支持 JPG、PNG、GIF、WebP 和 AVIF。根路径如 `/images/a.jpg` 不会自动打包上传，请先改成相对路径。非 ZIP 文件每次最多 15 MB、2000 篇。

## 只有 RSS 或 Atom 怎么办

把 [RSS 2.0](https://www.rssboard.org/rss-specification) 或 [Atom](https://www.rfc-editor.org/rfc/rfc4287) 保存成 XML 文件再选择。订阅源可能只有最近几篇或摘要。对比旧站篇数和每篇末尾，缺失正文请从原站重新导出。向导不会访问旧站抓取全文。

## 从 Hugo 迁移固定链接

原文地址是 `/post/sunset` 时，设置 `slug: sunset` 即可。向导按 `pathname`、`slug`、首个别名、简单的 `url`（如 `/post/sunset`）、`abbrlink` 的顺序取值。只靠文件名或 Hugo 全局规则生成的路径，发布前请逐篇核对。

VanBlog 发布后使用 `/post/<路径名>`，没有路径名时使用数字编号。旧站使用 `/2024/04/sunset/` 等路径时，在反向代理上将旧地址做 301 重定向，并实际打开旧链接检查跳转。站内链接不会批量改写。

## 重复、失败或缺图怎么办

- 同名、网址冲突、私密、未发布或只有摘要的文章默认不选。仍要导入同名文章时手动勾选，原文保留。冲突的路径会清空。旧密码不会复制，私密草稿发布前要另设密码。
- 缺图时先检查大小写和目录，修好后换文件重试。没有正文的条目无法勾选。
- 中断后留在窗口内再次保存，成功的草稿不会重建。关闭后重新选文件，核对重复提示和报告。已上传的图片不会随保存失败自动删除。
- 先发布一篇可公开的文章，用未登录窗口检查正文、图片、日期和旧链接，再切换域名。
