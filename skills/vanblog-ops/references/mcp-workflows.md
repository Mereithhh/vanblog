# VanBlog MCP Server (`/api/mcp`) Workflows

Connect your assistant to `/api/mcp` using Streamable HTTP. Request `tools/list` to see which actions the installed version supports.

## Client Configuration

Create an API Token in Admin -> System Settings -> Token Management, then configure Claude Code / Cursor / Antigravity:

```json
{
  "mcpServers": {
    "vanblog": {
      "type": "http",
      "url": "https://your-blog.com/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_VANBLOG_API_TOKEN"
      }
    }
  }
}
```

## Quick Protocol Probe

```bash
# Public discovery (no auth required)
curl -s https://your-blog.com/api/mcp

# Authenticated JSON-RPC tool list
curl -s -X POST https://your-blog.com/api/mcp \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Common Agent Workflows

1. **Draft -> Polish -> Publish**:
   - `create_draft` -> `polish_article` -> review -> `publish_draft` (automatically triggers ISR).
2. **Safe Article Update with Rollback**:
   - `get_article` -> `update_article` (auto-saves pre-edit snapshot) -> if needed, `list_revisions` + `restore_revision`.
3. **Comment Moderation & Author Reply**:
   - `list_comments(status: "waiting")` -> `moderate_comment(id, status: "approved")` -> `reply_comment(id, comment)`.
4. **Site Health & Analytics Check**:
   - `get_site_info` + `get_analytics` + `trigger_isr`.
