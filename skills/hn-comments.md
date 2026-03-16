---
name: hn-comments
description: Browse, read, and reply to HackerNews comments via CLI
---

# HackerNews Comments

## Commands

- `postcli hn comments list <story-id> [--limit N] [--recursive]`
- `postcli hn comments get <id>`
- `postcli hn comments reply <parent-id> <text>`
- `postcli hn comments upvote <id>`

## Examples

```bash
# List top-level comments on a story
postcli hn comments list 42069420

# List with reply threads
postcli hn comments list 42069420 --recursive --limit 10

# Get a single comment
postcli hn comments get 42069500

# Reply to a comment (requires auth)
postcli hn comments reply 42069500 "Great point, I agree."

# Upvote a comment (requires auth)
postcli hn comments upvote 42069500

# Comments as JSON
postcli hn comments list 42069420 --json | jq '.[0].by'
```

## JSON Fields

id, by, text, publishedAt, parentId, childIds, dead

## Notes

- The `--recursive` flag fetches reply threads (up to 5 children per comment, 3x limit total)
- Reply and upvote require authentication via `postcli hn auth login`
- The `text` field may contain HTML; use `--json` for raw output
