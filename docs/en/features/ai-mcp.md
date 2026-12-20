---
title: Write and manage your blog with VanBlog Agent
description: Compare AI edits, find popular posts and turn a follow-up idea into a draft. Learn how approval works and how to connect external tools.
---

VanBlog is a self-hosted **AI-native blog**. Edit selected text with AI right in your draft. Open the built-in VanBlog Agent to look up posts, traffic and comments or save the result of your conversation as a new draft.

## No API key yet?

Open VanBlog Agent to choose an outline or resume a draft. In the editor, check your post locally or [compare a revision from your own chat app](/en/features/editor). For live chat and blog management, connect a model below.

### Start with a topic

Choose **Write your first post** after setup. Type a topic and click **Generate outline with AI** to send it. Edit the outline before accepting it, or choose a local template. The topic fills an empty title. Select a paragraph to polish it, then review a suggested summary and tags before publishing.

### Try VanBlog AI

For tasks without a connected model, you can use VanBlog AI in the editor. Select a paragraph, choose a preset and click **Send selection**. Without a selection, the button says **Send full text**. Compare the result before applying it. The demo never calls a model.

When using the official service, your blog sends that text, task, hostname and installation public key to the gateway. DeepSeek Flash processes the text via OpenRouter. The pilot gateway stores pseudonymous identifiers, usage, timing, status and acceptance for 30 days. By default it keeps neither drafts nor responses. For each edit you may let operators diagnose issues by storing the request and entire draft, including unsaved text, encrypted for up to 7 days. When editing a selection, only that passage goes to the model. Each site gets up to 10 requests a day, subject to a shared budget. Both reset at midnight Singapore time. You can still copy a prompt or use your own model.

The default service at `https://vanblog-ai.mereith.com` requires a public HTTPS site. No model request is made until you click send. The site generates its keys on the first request. Allow public access to `/api/public/community-ai/key`. Set `VANBLOG_COMMUNITY_AI_URL=off` and restart to disable the service, or specify a trusted HTTPS gateway origin to use your own.

The editor shows the destination before sending to a custom gateway. Its operator sets the model, quotas and data retention policy. The official archive option is unavailable for custom gateways.

## Turn a popular post into a follow-up

1. Open VanBlog Agent and ask “Which three posts have the most views? Show me the titles and links.”
2. Pick one and ask “Read the second post. Which three questions did I leave unanswered?”
3. Choose a question. Try “Use the first question as a title. Save an outline as a draft and leave it unpublished.” Review the proposed draft, approve it and add your own experience in the editor.

## Connect a model

1. In **Settings → AI Assistant & MCP**, choose a model to fill in its API address and model ID, or enter your own OpenAI-compatible endpoint.
2. Select **Get API key** and paste the key issued by that provider. Enter a new key when switching services. Never enter a key on the public demo.
3. Leaving the key field fetches the provider’s models. Search and select one, or use **Refresh models**. If the provider has no catalog, enter the ID manually.
4. Select **Test connection**. It requests a text reply and then checks a dummy tool call. This can incur up to two billable requests. The test reads no posts and performs no blog operations. Text editing can work even if the tool check fails.
5. Enable AI and select **Save**. Edits send selected text or the full draft to the chosen provider. The agent also sends tool results.

### Choose models by task

Your existing connection remains the default. Select **Add model** to configure another endpoint, key and optional label. The top selector changes which connection you edit. Choose the model for each task before saving. For example, use GLM for editing and translation, DeepSeek for expansion and custom prompts, and a tool-capable model for VanBlog Agent. Titles, summaries and tags share one setting.

Unassigned tasks use the default. Removing a model and saving resets its tasks to the default. If the agent’s model, endpoint or key changes during approval, start the task again.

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
