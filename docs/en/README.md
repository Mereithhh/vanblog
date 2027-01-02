---
home: true
icon: home
index: false
heroText: VanBlog
heroImage: /assets/v2/agent-split-editor-light.webp
tagline: An open-source, self-hosted AI-native blog and headless CMS. Review AI edits in your draft. Ask VanBlog Agent to find past posts, organize tags and manage comments.
actions:
  - text: Get started
    link: /en/guide/get-started.html
    type: primary

  - text: Meet VanBlog Agent
    link: /en/features/ai-mcp.html
    type: secondary

  - text: 🎨 Theme Marketplace (15)
    link: /en/marketplace/themes.html
    type: secondary

  - text: 🧩 Plugin Marketplace (12)
    link: /en/marketplace/plugins.html
    type: secondary

  - text: ✈️ Live Demo
    link: https://blog-demo.mereith.com
    type: secondary

  - text: Update your blog
    link: /en/guide/update
    type: secondary

features:
  - title: Edit with AI
    icon: robot
    details: Compare suggestions line by line and choose what to keep.

  - title: Manage posts and comments
    icon: comments
    details: Ask which posts need tags. The agent asks before making changes by default.

  - title: Connect your tools
    icon: plug
    details: Connect Codex or Claude Code via MCP to turn a code change into a draft.

  - title: Share public posts with AI tools
    icon: book
    details: An index and Markdown exports help tools find the original text.

  - title: Write and publish
    icon: keyboard
    details: Preview Markdown or rich text and choose from 15 themes.

  - title: Choose your model and hosting
    icon: database
    details: Use a hosted model or local Ollama. Start with SQLite or keep MongoDB.

copyright: false
footer: GPL-3.0 | Copyright © 2022-present Mereith
---

## What makes VanBlog AI-native?

- **Edit in place.** Select a paragraph, shorten or translate it, then compare the changes line by line. Save your draft and open [VanBlog Agent](https://vanblog.mereith.com/en/features/ai-mcp) with `⌘J` or `Ctrl+J` to discuss the next edit.
- **Manage the blog in conversation.** Ask “Which posts still need tags?” Have the agent suggest tags for each one. By default, the built-in agent asks before editing, publishing or moderating comments.
- **Bring your own tools.** Connect Codex or Claude Code via MCP and turn a set of commits into a draft in VanBlog. You can also give the built-in agent access to your knowledge base.
- **Make public posts easy to read.** An [index and Markdown versions of published posts](https://vanblog.mereith.com/en/features/webmcp-geo) let compatible AI tools find articles and read the original text.

Use DeepSeek, OpenAI, Anthropic or a local Ollama model. You can also write in Markdown or rich text without a model and export your posts at any time. Already have a frontend? Use VanBlog as a [headless CMS](https://vanblog.mereith.com/en/features/headless-cms-hexo).

## Ready to read

VanBlog renders public posts as static HTML, including equations and highlighted code. Readers can start reading and open the mobile menu while the rest of the site scripts download. The browser only loads Mermaid when a page contains a diagram.

## Start here

1. [Explore the dashboard](https://blog-demo.mereith.com/admin/user/login). Use `demo` for both the username and password. Publishing and live AI are disabled. Other visitors can see drafts, so keep private data out of them.
2. [Start your blog](https://vanblog.mereith.com/en/guide/get-started). A new site can run in one Docker container with a local SQLite database. Existing MongoDB sites can keep their database.
3. [Pick a theme](https://vanblog.mereith.com/en/marketplace/themes). Preview all 15 themes in light and dark mode. Six animate as you switch between posts. Updates keep your chosen theme.

## What’s new

**[v2.13.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.2)** Hardens `/static` path normalization and scheduled backup file permissions so private backups, exports and non-image uploads stay blocked under non-normalized URLs (thanks to Mironshoh Davronov). [See changelog](https://vanblog.mereith.com/changelog)

**[v2.13.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.13.1)** Search article and draft titles for `C++`, `Node.js` or `[basics]` in the dashboard, VanBlog Agent and MCP. Punctuation now matches exactly.

**[v2.8.3](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.3)** hardens online update extraction and static file deletion against symlink and path traversal issues ([#637](https://github.com/Mereithhh/vanblog/issues/637)).

**[v2.8.2](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.2)** lets you dismiss the update above the navigation on the docs and demo sites. The demo sign-in page explains the shared account and draft visibility.

**[v2.8.1](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.1)** delivers public posts and highlighted code in the initial HTML. Readers can open the mobile menu while scripts download. [See the slow-network test](https://vanblog.mereith.com/en/blog/vanblog-2-8-1).

**[v2.8.0](https://github.com/Mereithhh/vanblog/releases/tag/v2.8.0)** adds a live typography preview, article sidebar widgets and scheduled imports from public GitHub repositories into drafts.

[Preview the themes](https://vanblog.mereith.com/en/marketplace/themes) · [How to update](https://vanblog.mereith.com/en/guide/update)

## A look inside

### VanBlog Agent beside your draft or in a full window

| Plan a post in a full window | Ask for suggestions beside your draft |
| --- | --- |
| ![Full-screen chat](/assets/v2/agent-fullscreen-light.webp) | ![Resize the chat alongside a draft](/assets/v2/agent-split-editor-light.webp) |

### From draft to published post

| Writing with live preview | The published post |
| --- | --- |
| ![Markdown and live preview with a callout and code](/assets/v2/admin-editor-light.webp) | ![The same post with a table of contents](/assets/v2/article-reader-light.webp) |

### Manage the blog

| Check traffic and pending work | Checking for updates |
| --- | --- |
| ![Dashboard with sample data](/assets/v2/admin-dashboard-light.webp) | ![Check for updates and choose a download source](/assets/v2/admin-ota-update-light.webp) |

### Theme previews ([see all 15](https://vanblog.mereith.com/en/marketplace/themes))

| Studio for personal blogs | Research Folio for projects and notes |
| --- | --- |
| ![Studio](/assets/themes/vanblog-v2-light.webp) | ![Research Folio](/assets/themes/research-folio-light.webp) |

| Atelier Bento for portfolios | Terminal Cyber for technical notes |
| --- | --- |
| ![Atelier Bento](/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber](/assets/themes/terminal-cyber-dark.webp) |
