---
title: Studio Agent, AI Polish & MCP Server
icon: robot
order: 2
---

# 🤖 Studio Agent, AI Writing Polish & Native MCP Server

## Built-in Studio Agent (Full-Screen `/admin/agent` + Non-Blocking Split Pane `⌘J`)

VanBlog ships with an interactive operational Agent powered by a zero-bloat streaming tool-calling harness over **50 native MCP tools** plus **custom external Streamable HTTP MCP servers**. Two seamlessly synchronized modes share one live conversation session:

### 1. Full-Screen Studio (`/admin/agent`)
Click **VanBlog Agent** in the sidebar (or click the expand icon from the split dock) for a dedicated workspace with a persistent Skills rail, `50 native tools` / external MCP status card, safety toggle, and wide Markdown/table canvas.

![VanBlog Agent Full-Screen Studio](/assets/v2/agent-fullscreen-light.webp)

### 2. Non-Blocking Resizable Split Pane (`⌘J` / `Ctrl+J`)
Press **`⌘J` / `Ctrl+J`** anywhere in `/admin` to dock VanBlog Agent side-by-side with **zero modal backdrop**:

- **True side-by-side layout**: Edit posts in the Dual-Mode Editor or filter your Articles table on the left while chatting on the right — zero dimming or blocked clicks.
- **Drag-to-resize & context-aware**: Drag the vertical divider handle to resize (width persisted automatically; double-click to reset). Opening a post/draft in the editor automatically attaches its active context.
- **Mobile bottom sheet**: Automatically adapts into a native gesture-friendly bottom sheet on narrow viewports.

![Non-Blocking Resizable Split-Pane Agent beside Editor](/assets/v2/agent-split-editor-light.webp)

![Non-Blocking Resizable Split-Pane Agent beside Articles](/assets/v2/agent-split-articles-light.webp)

### 3. Skills, External Custom MCP & Safety Guardrails
- **One-click presets**: DeepSeek (with collapsible `reasoning_content`), OpenAI, Anthropic, OpenRouter, and Ollama in **Admin → Settings → AI Assistant & MCP**.
- **5 built-in skills + custom skills**: **General Studio Agent**, **Analytics & Site Config**, **Writer & Editor**, **Comment Moderator**, **SEO & GEO Auditor**, plus user-defined custom skills.
- **Extensible via Custom MCP**: Attach any Streamable HTTP MCP server right in Settings with live **Test & Discover Tools**.
- **Human-in-the-loop safety**: Read-only tools auto-run inside an `<tool_output untrusted="true">` prompt-injection boundary; every write, config edit, publish, moderation, or delete call pauses for one-click **Approve / Reject** confirmation with full JSON args (or optional per-session auto-approve). Disabled in `VAN_BLOG_DEMO=true` mode.

![AI Presets & Live External MCP Discovery](/assets/v2/admin-ai-mcp-settings-light.webp)

## Built-in AI Writing Assistant
Inside the Markdown/TipTap editor, click **AI Polish** or select text to proofread, rewrite with line-by-line diffs, translate, summarize, or suggest tags. A revision snapshot is saved automatically before replacing content.

## Native MCP Server (`/api/mcp` · 50 Tools)
VanBlog exposes a built-in **Model Context Protocol (MCP)** endpoint at `/api/mcp` with **50 ready-to-use tools** covering articles, drafts, revisions, categories, tags, comments & anti-spam settings, site info, menus, friend links, socials, about, custom pages, custom CSS/JS/head, themes, plugins, deep PV/UV & content-health analytics, media, AI polish, and ISR.

### Connect Claude Code / Cursor / Codex

1. Create an API Token in **Admin → Settings → API Tokens**.
2. Add the MCP server configuration:

```json
{
  "mcpServers": {
    "vanblog": {
      "type": "http",
      "url": "https://your-blog.example.com/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_VANBLOG_API_TOKEN"
      }
    }
  }
}
```

Once connected, you can ask your AI coding agent directly:
- *"Draft a technical post about SQLite WAL mode, tag it `Database`, and publish it to my VanBlog."*
- *"Show pending comments and approve non-spam ones."*
- *"Switch my blog theme to `atelier-bento` and enable the `vanblog-ai-summary-card` plugin."*
