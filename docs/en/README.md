---
home: true
icon: home
index: false
heroText: VanBlog
heroImage: /assets/v2/agent-split-editor-light.webp
tagline: An open source blog on your own server. Write posts, share photos and reply to readers. Connect an AI assistant when you want a second opinion.
actions:
  - text: Get started
    link: /en/guide/get-started.html
    type: primary

  - text: Write with AI
    link: /en/features/ai-mcp.html
    type: secondary

  - text: 🎨 Theme Marketplace (12)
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
  - title: Write and preview posts
    icon: keyboard
    details: Use the toolbar or Markdown. Preview code, diagrams and tables while you write.

  - title: Ask for suggestions
    icon: robot
    details: Connect your preferred AI service. Review suggested edits beside your draft.

  - title: Check for updates
    icon: cloud-arrow-up
    details: Install compatible versions from the dashboard. Some updates require a new Docker image.

  - title: Make it yours
    icon: palette
    details: Try 12 themes in light and dark mode. Updates keep your choice.

  - title: Photos and comments
    icon: comments
    details: Find and reuse images. Review comments and reply from the dashboard.

  - title: Keep your data
    icon: database
    details: Start with SQLite or keep an existing MongoDB database. Export posts as Markdown.

copyright: false
footer: GPL-3.0 | Copyright © 2022-present Mereith
---

## Start here

1. [Explore the dashboard](https://blog-demo.mereith.com/admin/user/login). Use `demo` for both the username and password. The demo limits changes and AI requests. Keep personal information out of it.
2. [Start your blog](https://vanblog.mereith.com/en/guide/get-started). A new site can run in one Docker container with a local SQLite database. Existing MongoDB sites can keep their database.
3. [Pick a theme](https://vanblog.mereith.com/en/marketplace/themes). Preview all 12 themes in light and dark mode. Updates keep your chosen theme.

## What’s new

**[v2.6.0](https://github.com/Mereithhh/vanblog/releases/tag/v2.6.0)** brings `more` back to the toolbar. Click to end the homepage excerpt at the cursor, turn a paragraph into a titled callout, or copy a photo straight into another draft.

Use the outline to jump between sections while the preview scrolls with you. Readers can open photos and see their captions. The dashboard now announces new versions, and you can send feedback from the editor. [See a photo essay take shape](https://vanblog.mereith.com/en/blog/vanblog-2-6) · [How to update](https://vanblog.mereith.com/en/guide/update)

## A look inside

### From draft to published post

| Writing with live preview | The published post |
| --- | --- |
| ![Markdown and live preview with a callout and code](/assets/v2/admin-editor-light.webp) | ![The same post with a table of contents](/assets/v2/article-reader-light.webp) |

### Ask for help while you write

| Plan a post in a full window | Ask for suggestions beside your draft |
| --- | --- |
| ![Full-screen chat](/assets/v2/agent-fullscreen-light.webp) | ![Resize the chat alongside a draft](/assets/v2/agent-split-editor-light.webp) |

### Manage the blog

| Check traffic and pending work | Checking for updates |
| --- | --- |
| ![Dashboard with sample data](/assets/v2/admin-dashboard-light.webp) | ![Check for updates and choose a download source](/assets/v2/admin-ota-update-light.webp) |

### Theme previews ([see all 12](https://vanblog.mereith.com/en/marketplace/themes))

| Studio for personal blogs | Research Folio for projects and notes |
| --- | --- |
| ![Studio](/assets/themes/vanblog-v2-light.webp) | ![Research Folio](/assets/themes/research-folio-light.webp) |

| Atelier Bento for portfolios | Terminal Cyber for technical notes |
| --- | --- |
| ![Atelier Bento](/assets/themes/atelier-bento-light.webp) | ![Terminal Cyber](/assets/themes/terminal-cyber-dark.webp) |
