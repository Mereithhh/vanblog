---
title: Studio Agent, AI Polish & MCP Server
icon: robot
order: 2
---

# 🤖 Studio Agent, AI Writing Polish & Native MCP Server

## Built-in Studio Agent (`⌘J` / `Ctrl+J`, `v2.4.0+`)
Press **`⌘J` / `Ctrl+J`** anywhere in the Admin Studio (or click **VanBlog Agent** in the sidebar) to open the built-in interactive operations drawer powered by VanBlog's lightweight zero-dependency Agent Harness and 23 native MCP tools:

- **Zero extra setup**: Reuses your configured OpenAI-compatible or Anthropic provider in **Admin → Settings → AI Assistant & MCP**.
- **4 built-in skills**: **General Ops**, **Writer & Polish** (automatically aware of the active draft/article in the editor), **Comment Moderator**, and **SEO / GEO Audit**.
- **Human-in-the-loop safety**: Read-only tools auto-run inside an untrusted-output boundary; every write, publish, moderation, or delete call pauses with an **Approve / Reject** card before touching your database. No host shell or filesystem tools are exposed, and execution is disabled in `VAN_BLOG_DEMO=true` mode.

## Built-in AI Writing Assistant
Configure any OpenAI-compatible provider (OpenAI, Claude via gateway, DeepSeek, Ollama, OpenRouter) in **Admin → Settings → AI Assistant & MCP**. Inside the Markdown editor, click **AI 润色 / AI Polish** to proofread, translate, summarize, generate SEO descriptions/tags, or expand sections with one-click diff apply.

## Native MCP Server (`/api/mcp`)
VanBlog exposes a built-in **Model Context Protocol (MCP)** endpoint at `/api/mcp` with **23 ready-to-use tools** covering articles, drafts, categories, tags, comments, themes, plugins, site settings, analytics, and backup!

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
