---
name: hn-search
description: Search HackerNews stories by keyword via Algolia
---

# HackerNews Search

## Commands

- `postcli hn search query <text> [--limit N] [--by-date] [--ask] [--show]`

## Examples

```bash
# Search by relevance
postcli hn search query "rust programming"

# Search sorted by date
postcli hn search query "AI agents" --by-date --limit 10

# Search only Ask HN posts
postcli hn search query "favorite tools" --ask

# Search only Show HN posts
postcli hn search query "weekend project" --show

# JSON output
postcli hn search query "typescript" --json | jq '.[].title'
```

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `-l, --limit <n>` | Number of results | 20 |
| `-d, --by-date` | Sort by date instead of relevance | false |
| `--ask` | Only Ask HN posts | false |
| `--show` | Only Show HN posts | false |

## JSON Fields

id, title, url, text, by, score, commentCount, publishedAt, hnUrl

## Notes

- Search is powered by the Algolia HN Search API
- No authentication is required for search
- By default, results are ranked by relevance (Algolia's ranking algorithm)
- The `--ask` and `--show` flags are mutually exclusive
