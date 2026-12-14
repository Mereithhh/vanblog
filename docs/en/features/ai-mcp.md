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

1. In **Settings → AI Assistant & MCP**, choose a model to fill in its API address and model ID, or enter your own OpenAI-compatible endpoint.
2. Select **Get API key** and paste the key issued by that provider. Enter a new key when switching services. Never enter a key on the public demo.
3. Select **Test connection**. This sends a short prompt, which may incur a small charge. After receiving a text reply, enable AI and select **Save**. Ask the agent to list your three most recent posts to check tool support.

Edits send the selected text or full draft to the provider. The agent also sends tool results. Review the provider’s data policy before sharing private drafts.

### Try it for free

- **GLM-4.7-Flash**. Get a [Zhipu API key](https://bigmodel.cn/usercenter/proj-mgmt/apikey) and choose `glm-4.7-flash`. Text input and output are currently free. Concurrency depends on the account. FlashX is a separate paid model. [Check pricing](https://docs.bigmodel.cn/cn/guide/start/pricing).
- **OpenRouter Free**. Get an [OpenRouter key](https://openrouter.ai/settings/keys) and use `openrouter/free`. The router picks an available free model for each request. Speed and quality vary. Requests are limited and a single agent task may use several. [How routing works](https://openrouter.ai/openrouter/free).
- **Local Ollama**. Install [Ollama](https://ollama.com/library/qwen3.5:4b), run `ollama run qwen3.5:4b` and enter `ollama` as the key. You supply the hardware and pay no cloud API fee. Inside Docker, `127.0.0.1` refers to the VanBlog container. If Ollama is a service named `ollama` on the same Docker network, use `http://ollama:11434/v1`.

Free tiers and limits can change. A text reply alone does not confirm support for agent tools.

### Connect DeepSeek

Use the [official API](https://api-docs.deepseek.com/) at `https://api.deepseek.com`. Existing addresses ending in `/v1` also work. Choose `deepseek-flash` for editing or `deepseek-v4-pro` for more complex work. If you have `deepseek-chat` or `deepseek-reasoner` saved, select a current preset, test it and save. You need a [DeepSeek API key](https://platform.deepseek.com/api_keys). Usage is billed separately.

- **DNS errors** (`ENOTFOUND` or `EAI_AGAIN`). Check spelling and DNS on the blog server or container. Your browser may resolve `api.deepseek.com` even when the server cannot. VanBlog retries failed name resolution once with an absolute domain name without resending the prompt.
- **401 or 403**. Check the key and model access. **402** indicates insufficient credit. For **429**, check limits or try again later.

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
