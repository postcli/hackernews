# MCP Server

PostCLI HackerNews exposes an [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server with 14 tools, letting AI agents browse, search, submit, and interact with HackerNews through natural language.

## Starting the Server

```bash
postcli-hn --mcp
```

Or via the PostCLI main CLI:

```bash
postcli --mcp hackernews
```

The server communicates over stdio using the MCP protocol.

## Claude Code Setup

Add to your `.claude/settings.json`:

```json
{
  "mcpServers": {
    "hackernews": {
      "command": "postcli-hn",
      "args": ["--mcp"]
    }
  }
}
```

Then ask Claude things like:

- "What are the top HN stories right now?"
- "Search HN for articles about Rust async"
- "Show me the comments on story 42069420"
- "What is pg's karma?"

## Claude Desktop Setup

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "hackernews": {
      "command": "postcli-hn",
      "args": ["--mcp"]
    }
  }
}
```

## Tool Reference

| Tool | Description | Auth Required |
|------|-------------|:---:|
| `test_connection` | Test HackerNews authentication status | No |
| `list_stories` | List stories by type (top, new, best, ask, show, job) | No |
| `get_story` | Get a story by ID with full details | No |
| `list_comments` | List comments on a story (top-level or threaded) | No |
| `get_comment` | Get a single comment by ID | No |
| `get_user` | Get a user profile by username | No |
| `search_stories` | Search stories by keyword (via Algolia) | No |
| `list_past_stories` | Yesterday's top stories ranked by score | No |
| `list_recent_comments` | List recent global comments | No |
| `list_threads` | List a user's comment threads | No* |
| `submit_link` | Submit a link to HN | Yes |
| `submit_text` | Submit a text post (Ask HN, Show HN) | Yes |
| `comment` | Comment on a story or reply to a comment | Yes |
| `upvote` | Upvote a story or comment | Yes |

### Tool Parameters

#### test_connection

No parameters.

#### list_stories

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `type` | string | `"top"` | Story type: top, new, best, ask, show, job |
| `limit` | number | 30 | Max stories to return |
| `offset` | number | 0 | Offset for pagination |

#### get_story

| Param | Type | Description |
|-------|------|-------------|
| `id` | number | Story ID |

#### list_comments

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `story_id` | number | | Story ID |
| `limit` | number | 20 | Max top-level comments |
| `recursive` | boolean | false | Include reply threads |

#### get_comment

| Param | Type | Description |
|-------|------|-------------|
| `id` | number | Comment ID |

#### get_user

| Param | Type | Description |
|-------|------|-------------|
| `username` | string | HN username |

#### search_stories

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `query` | string | | Search query |
| `limit` | number | 20 | Max results |
| `sort_by_date` | boolean | false | Sort by date instead of relevance |
| `tags` | string | | Filter: "ask_hn", "show_hn", "story" |

#### list_past_stories

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | number | 30 | Max stories to return |

#### list_recent_comments

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `limit` | number | 20 | Max comments to return |

#### list_threads

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `username` | string | | HN username (defaults to authenticated user if omitted) |
| `limit` | number | 20 | Max comments to return |

*Note: `list_threads` requires auth only when no username is provided, as it defaults to the authenticated user.*

#### submit_link

| Param | Type | Description |
|-------|------|-------------|
| `title` | string | Story title |
| `url` | string | URL to submit |

#### submit_text

| Param | Type | Description |
|-------|------|-------------|
| `title` | string | Story title (prefix with "Ask HN:" or "Show HN:" as needed) |
| `text` | string | Post body text |

#### comment

| Param | Type | Description |
|-------|------|-------------|
| `parent_id` | number | ID of the story or comment to reply to |
| `text` | string | Comment text |

#### upvote

| Param | Type | Description |
|-------|------|-------------|
| `id` | number | Item ID to upvote |

## MCP Inspector

For development and debugging, use the MCP inspector:

```bash
npm run dev:mcp
```

This launches the inspector UI where you can test tools interactively.
