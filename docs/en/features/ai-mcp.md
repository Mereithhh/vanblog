---
title: AI Assistant & MCP Server
icon: robot
order: 2
---

# 🤖 AI Writing Polish & Native MCP Server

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
