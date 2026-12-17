---
title: Plugin marketplace
description: Add reading aids, announcements, notifications and scheduled backups.
icon: plug
order: 2
---

Open **Plugins** in the dashboard to change settings or turn individual plugins on and off. The defaults below apply to new blogs.

| Plugin | ID | Default | What it does |
| --- | --- | --- | --- |
| Article details for search engines | `vanblog-seo-jsonld` | On | Provide the title, author and publication date in a format search engines can read (JSON-LD). |
| Reading time | `vanblog-reading-time` | On | Show a word count and estimated reading time above each post. |
| Reading progress | `vanblog-reading-progress` | On | Show how far readers have scrolled. Choose the bar color and thickness. |
| Enlarge images | `vanblog-image-lightbox` | On | Open a larger view of a photo. Press Esc or click outside it to close. |
| Open external links in a new tab | `vanblog-external-links` | On | Keep the article open when a reader follows a link to another site. |
| Site announcement | `vanblog-announcement-bar` | Off | Post a dismissible notice at the top of your blog in Chinese and English. |
| Include a source link | `vanblog-copy-copyright` | Off | Append a link to the original post when readers copy a long passage. |
| Subscribe after reading | `vanblog-rss-footer` | Off | Add an RSS or newsletter link at the end of a post. |
| Post overview | `vanblog-ai-summary-card` | Off | Show a collapsible summary and chapter list above the article. |
| Notify search engines | `vanblog-sitemap-ping` | Off | Tell search engines that support IndexNow when you publish or edit a post. Indexing is up to each search engine. |
| Scheduled backups | `vanblog-auto-backup` | Off | Back up site data daily and choose how many recent copies to keep. |
| Post and comment alerts | `vanblog-webhook-notifier` | Off | Send a message to your webhook when a post goes live or a comment arrives. |

[Download the catalog](/marketplace/plugins.json)

## Post and comment alerts

1. In **Plugins**, open **Post and comment alerts** and paste the webhook URL. VanBlog recognizes DingTalk, WeCom, Feishu, Lark, Slack and Discord URLs. For a proxy, choose the **Message format** manually.
2. If your DingTalk, Feishu or Lark bot requires a keyword, set it to `VanBlog` or use the same custom keyword on both sides. If signing is enabled, enter the bot's signing secret. You can use both together.
3. Select the events and click **Save, enable and test** or **Save and test** if the plugin is already enabled. Look for a sample message in your group. Testing creates no posts or comments. If the bot rejects the message, check its security settings and try again.

Email works independently. Configure each bot URL once. If both the plugin and comment settings use the same bot URL for comments, the comment settings take precedence. Keep webhook URLs and signing secrets private.

**Generic JSON** sends an HTTP POST with `event` set to `afterCreateArticle` or `afterComment`. Post metadata in `data.article` excludes the body and password. Comments are in `data.comment`. Spam is skipped. Test requests set `data.test` to `true` and expect a 2xx response. The two generic integrations send different payloads, so using the same URL for both sends two comment events. Only same-origin 307 and 308 redirects are allowed.

## Custom plugins

Plugins can add elements to pages or run after events such as `afterComment` and `onBackup`. Review the code before installing a plugin.

To propose an addition to VanBlog, [open a pull request](https://github.com/Mereithhh/vanblog/pulls) with the source and an example. The catalog is generated from the built-in definitions when preparing a release.
