---
title: Get help writing and managing your blog
description: See how to connect an AI service, edit a paragraph and check which posts people read.
---

## Connect a model

In Settings, choose an AI service such as DeepSeek, OpenAI, Anthropic, OpenRouter or Ollama. Enter the connection details, test the connection and save. The public demo does not make live model calls.

## Ask a question beside a draft

Open a post and press `⌘J` or `Ctrl+J`. Ask for three possible titles or a simpler introduction. Drag the divider to adjust the width. On phones the conversation opens from the bottom.

To revise a paragraph, select it and choose AI Polish. Compare the suggested changes before applying them. You can also return to a previous revision.

![Chat alongside your draft](/assets/v2/agent-split-editor-light.webp)

## Continue in a larger window

Open VanBlog Agent in the sidebar or expand your chat. The same conversation follows you. Try asking which posts had the most readers last month.

![Review a conversation in a larger window](/assets/v2/agent-fullscreen-light.webp)

The assistant can look up information directly. By default it asks before publishing, deleting or changing settings. Review the proposed changes before you approve them. Automatic approval skips this step.

## Connect other tools

MCP lets an assistant call tools from another service. For example, you can add a knowledge base that supports Streamable HTTP in AI settings. Test the connection, review the list of tools and save. Choose read-only access if you only need to look things up.

VanBlog also provides `/api/mcp` for external assistants. Use `GET /api/mcp` to see which tools your version provides.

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
