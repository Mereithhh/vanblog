---
home: true
icon: home
index: false
heroText: VanBlog v2.5
heroImage: /merge.png
tagline: An AI-Native Self-Hosted Blog & Headless CMS — Full-Screen & Resizable Split-Pane Agent (⌘J) · 50 Native Tools + Custom MCP · Signed Dual-Region OTA · Full-Stack GEO · ~165 MiB SQLite Container
actions:
  - text: 🚀 Get Started
    link: /en/guide/get-started.html
    type: primary

  - text: 🤖 Studio Agent & MCP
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

features:
  - title: Full-Screen & Resizable Split-Pane Agent (⌘J) + Custom MCP
    icon: robot
    details: Plug in DeepSeek, OpenAI, or Anthropic for a dedicated full-screen workspace or a non-blocking, drag-to-resize split pane right beside your editor and posts (sharing one live session). Calls 50 native tools + custom HTTP MCP servers with Approve/Reject write guardrails.

  - title: Ed25519-Signed Dual-Region OTA Hot Updates
    icon: cloud-arrow-up
    details: Upgrade minor releases right from Admin Settings in ~5 seconds with zero Caddy/HTTPS downtime. Races China & Global mirrors, verifies Ed25519 signatures + SHA256, auto-rolls back within 30s on failure, and works symlink-free on NAS/SMB/edge devices.

  - title: Full-Stack GEO & AI Search Native
    icon: globe
    details: Dynamic /llms.txt, /llms-full.txt, /post/:slug.md & Accept: text/markdown content negotiation, SSR JSON-LD, JSON Feed, and AI crawler robots.txt presets out of the box.

  - title: External AI & Agent Ecosystem (MCP · WebMCP · Skills)
    icon: code
    details: Native /api/mcp (50 tools), browser WebMCP (12 tools), and official skills via npx skills add Mereithhh/vanblog for Claude Code, Cursor, and Codex.

  - title: Highly Customizable & Developer Friendly
    icon: palette
    details: 12 trilingual themes across 7 distinct layout shells, .vbtheme.json bundles, 12 built-in + custom plugins, pure Headless CMS mode, and @vanblog/hexo-bridge.

  - title: Dual-Mode CodeMirror 6 ↔ TipTap Editor
    icon: pen-nib
    details: Lossless source/rich-text switching with live code highlighting, KaTeX, Mermaid preview, line-by-line Inline AI diffs, and revision snapshots.

  - title: Single-Container SQLite (~165 MiB) + MongoDB
    icon: database
    details: Spin up a complete blog with one Docker command and zero external database while keeping 100% seamless compatibility for existing MongoDB deployments.

  - title: 100% Built-in Comments & Native S3/R2 Media
    icon: comments
    details: Nested replies, forbidden-word filtering, moderation, and SMTP/Webhook alerts with zero external Waline container, plus local/S3/R2 WebP/AVIF media with lightbox pagination and Auto HTTPS.

copyright: false
footer: GPL-3.0 License | Copyright © 2022-present Mereith
---

## Live Screenshots

### Built-in VanBlog Agent: Full-Screen Studio & Non-Blocking Resizable Split Pane

| Full-screen `/admin/agent`: parallel tool calls & write approval card | Non-blocking split pane (`⌘J`): edit posts left, drag-resize & chat right |
| --- | --- |
| ![VanBlog Agent Full-Screen Studio](/assets/v2/agent-fullscreen-light.webp) | ![Non-Blocking Resizable Split-Pane Agent beside Editor](/assets/v2/agent-split-editor-light.webp) |

### Custom External MCP Tool Discovery & Ed25519-Signed Dual-Region OTA

| AI presets + live Streamable HTTP MCP tool discovery | GEO crawler presets + signed dual-region OTA hot updates |
| --- | --- |
| ![AI & Custom External MCP Discovery](/assets/v2/admin-ai-mcp-settings-light.webp) | ![GEO & Signed Dual-Region OTA Hot Updates](/assets/v2/admin-ota-update-light.webp) |
