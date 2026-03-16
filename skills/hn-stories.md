---
name: hn-stories
description: Browse and manage HackerNews stories via CLI
---

# HackerNews Stories

## Commands

- `postcli hn stories list [--type top|new|best|ask|show|job] [--limit N] [--offset N]`
- `postcli hn stories get <id>`
- `postcli hn stories upvote <id>`
- `postcli hn stories past [--limit N]`

## Examples

```bash
# Top 10 stories
postcli hn stories list --limit 10

# Show HN stories as JSON
postcli hn stories list --type show --json

# Get story details
postcli hn stories get 42069420

# Yesterday's top stories
postcli hn stories past --limit 5

# Upvote a story (requires auth)
postcli hn stories upvote 42069420
```

## JSON Fields

id, title, url, text, by, score, commentCount, publishedAt, hnUrl

## Story Types

| Type | Description |
|------|-------------|
| top | Front page stories |
| new | Newest stories |
| best | Highest scored stories |
| ask | Ask HN posts |
| show | Show HN posts |
| job | Job postings |
