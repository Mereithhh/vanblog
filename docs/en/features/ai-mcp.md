---
title: Write and manage your blog with VanBlog Agent
description: Compare AI edits, find popular posts and turn a follow-up idea into a draft. Learn how approval works and how to connect external tools.
---

VanBlog is a self-hosted **AI-native blog**. Edit selected text with AI right in your draft. Open the built-in VanBlog Agent to look up posts, traffic and comments or save the result of your conversation as a new draft.

## Turn a popular post into a follow-up

1. Open VanBlog Agent and ask “Which three posts have the most views? Show me the titles and links.”
2. Pick one and ask “Read the second post. Which three questions did I leave unanswered?”
3. Choose a question. Try “Use the first question as a title. Save an outline as a draft and leave it unpublished.” Review the proposed draft, approve it and add your own experience in the editor.

## Connect a model

In Settings, choose an AI service such as DeepSeek, OpenAI, Anthropic, OpenRouter or Ollama. Enter the connection details, test the connection and save. The model you choose receives the content you submit. The public demo does not make live model calls.

## Ask a question beside a draft

Save the post and press `⌘J` or `Ctrl+J`. Ask for three possible titles or a simpler introduction. Drag the divider to adjust the width. On phones the conversation opens from the bottom. The agent can look up a saved post by ID. Edits stored only in your browser are invisible to it.

To revise a paragraph, select it and choose **Shorten** or **Polish** from the floating toolbar. Compare the suggested changes before applying them. You can also return to a previous revision.

![Chat alongside your draft](/assets/v2/agent-split-editor-light.webp)

## Continue in a larger window

Open VanBlog Agent in the sidebar or expand your chat. The same conversation follows you. Ask which articles still need tags or which comments are waiting for review.

![Review a conversation in a larger window](/assets/v2/agent-fullscreen-light.webp)

The assistant can look up information directly. By default it asks before publishing, deleting or changing settings. Review the proposed changes before you approve them. Automatic approval skips this step.

## Connect other tools

MCP lets an assistant call tools from another service. For example, you can add a knowledge base that supports Streamable HTTP in AI settings. Test the connection, review the list of tools and save. Choose read-only access if you only need to look things up.

VanBlog also provides `/api/mcp` for external assistants. Use `GET /api/mcp` to see which tools your version provides.

External clients can make changes with the permissions of their API token. The built-in agent’s approval prompts only apply to its own sessions. Configure approvals in your external client.

### Connect Claude Code, Cursor or Codex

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

Try one of these requests.
- *"Explain the latest commit to our readers. Save the result as an unpublished draft in VanBlog."*
- *"Show pending comments and approve non-spam ones."*
- *"Switch my blog theme to `atelier-bento` and enable the `vanblog-ai-summary-card` plugin."*
