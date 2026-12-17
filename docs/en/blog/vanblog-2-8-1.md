---
title: VanBlog 2.8.1 gets you reading sooner
description: On a simulated slow mobile connection, the homepage showed its first content in 436 ms, down from 924 ms. Public posts arrive with equations and highlighted code.
---

December 18, 2026 · VanBlog 2.8.1

**Update for v2.8.2** — The docs and demo sites now show a dismissible notice above the navigation. To try the editor, open the demo menu and select “Try the editor”. The performance figures below compare v2.8.0 and v2.8.1.

You open a post on your phone. You can see the title. You tap the menu, but nothing happens. A few seconds later, you tap again and it opens. We slowed down our connection to find out what happened between those two taps.

VanBlog now sends the text, outline, equations and highlighted code for public posts in the initial HTML. You can open the mobile menu even while the rest of the article is arriving. The menu stays open as the remaining scripts load.

[Try it on a photo essay](https://blog-demo.mereith.com/post/vanblog-2-6)

## How much sooner can you start reading?

We compared the same homepage and long post on v2.8.0 and v2.8.1.

| Measurement | v2.8.0 | v2.8.1 |
| --- | ---: | ---: |
| Homepage first contentful paint | 924 ms | 436 ms |
| Post first contentful paint | 1,000 ms | 424 ms |
| Homepage transfer, including prefetches | 938 kB | 454 kB |
| Post transfer, including prefetches | 769 kB | 401 kB |

We tapped the menu about 0.3 to 0.4 seconds after the first content appeared. All five attempts on the older version needed another tap. All five attempts on the new version opened the menu immediately.

We ran local production builds in Chromium with a 390 × 844 viewport, 1.6 Mbps download speed, 150 ms latency and a 4× CPU slowdown. The table shows medians from five cold browser loads per page per version, alternating between builds. Both served pre-generated pages with identical local content and images, with third-party requests disabled. Your server, network, images and custom scripts will affect the results.

## Keep your place on the page

A comment count wrapping onto a new line used to push the text down as you read. The header now reserves room for view and comment counts. The homepage also sends just the excerpts your theme needs, and the browser downloads Mermaid only for pages with diagrams.

## Updating

[Back up your data](/en/guide/backup) first. On the official v2.8.0 image, check for updates in the dashboard. Installation briefly restarts the blog. From v2.7.x or earlier, [pull the new image and recreate the container](/en/guide/update) with your existing data volume. Your comments stay in place.

If your content security policy blocks inline styles, set `VAN_BLOG_INLINE_CSS=false` and regenerate the pages. Sites with a configured CDN continue to use external stylesheets.
