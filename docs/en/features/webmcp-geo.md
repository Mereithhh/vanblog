---
title: How readers and AI tools find your posts
description: Share published posts with subscribers, search engines and AI tools.
---

## Follow a blog

Readers can subscribe through RSS (`/feed.xml`), Atom (`/atom.xml`) or JSON Feed (`/feed.json`). A feed reader shows new posts as they appear.

## Read an article as Markdown

Append `.md` to a public post URL or request `Accept: text/markdown`. For example, `/post/early-walk.md` returns the article text with its metadata. The site lists public posts at `/llms.txt` and includes full text at `/llms-full.txt`. Private and hidden posts are excluded from these indexes.

## Use an AI assistant in the browser

Browsers with WebMCP support can let an assistant search posts, open the current article or change the reading theme. Admin tools use your signed-in session. To connect a separate client, see [AI tools and MCP](./ai-mcp.md).

## Search and crawler settings

VanBlog includes structured information such as the post title, author and publication date in the page. This is called JSON-LD. Headings in a FAQ section can also supply questions and answers.

The `/robots.txt` presets let you request that crawlers index content, restrict access to search or stay away. These rules depend on crawler cooperation. Password-protect private material. Publishing an index cannot guarantee a search ranking or a citation.
