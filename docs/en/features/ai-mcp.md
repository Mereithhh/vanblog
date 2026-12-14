---
title: Studio Agent, AI Polish & MCP Server
icon: robot
order: 2
---

# 🤖 Studio Agent, AI Writing Polish & Native MCP Server

## Built-in Studio Agent (`⌘J` / `Ctrl+J`, `v2.4.0+`)
Press **`⌘J` / `Ctrl+J`** anywhere in the Admin Studio (desktop drawer with wide mode + mobile bottom sheet) to open the built-in interactive operations agent powered by VanBlog's zero-bloat Agent Harness, **50 native MCP tools**, and **custom external Streamable HTTP MCP servers**:

- **Zero extra setup + presets**: One-click presets for DeepSeek (with reasoning display), OpenAI, Anthropic, OpenRouter, and Ollama in **Admin → Settings → AI Assistant & MCP**.
- **5 built-in skills + custom skills**: **General Studio Agent**, **Analytics & Site Config**, **Writer & Editor**, **Comment Moderator**, **SEO & GEO Auditor**, plus user-defined custom skills.
- **Extensible via Custom MCP**: Attach any Streamable HTTP MCP server right in Settings with live tool discovery & testing.
- **Human-in-the-loop safety**: Read-only tools auto-run inside an untrusted-output boundary; every write, config edit, publish, moderation, or delete call defaults to an **Approve / Reject** card (with an optional per-session auto-approve toggle). Disabled in `VAN_BLOG_DEMO=true` mode.

## Built-in AI Writing Assistant
Configure any OpenAI-compatible provider (OpenAI, Claude via gateway, DeepSeek, Ollama, OpenRouter) in **Admin → Settings → AI Assistant & MCP**. Inside the Markdown editor, click **AI 润色 / AI Polish** to proofread, translate, summarize, generate SEO descriptions/tags, or expand sections with one-click diff apply.

## Native MCP Server (`/api/mcp`)
VanBlog exposes a built-in **Model Context Protocol (MCP)** endpoint at `/api/mcp` with **50 ready-to-use tools** covering articles, drafts, revisions, categories, tags, comments & anti-spam settings, site info, menus, friend links, socials, about, custom pages, custom CSS/JS/head, themes, plugins, deep PV/UV & content-health analytics, media, AI polish, and ISR!

### Connect Claude Desktop / Cursor / Codex

1. Create an API Token in **Admin → Settings → API Tokens**.
2. Add the MCP server configuration:

```json
{
  "mcpServers": {
    "vanblog": {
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
