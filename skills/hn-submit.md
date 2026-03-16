---
name: hn-submit
description: Submit links and text posts to HackerNews via CLI
---

# HackerNews Submit

## Commands

- `postcli hn submit link --title <title> --url <url>`
- `postcli hn submit text --title <title> --body <text>`

## Examples

```bash
# Submit a link
postcli hn submit link --title "My New Project" --url "https://example.com/project"

# Submit an Ask HN post
postcli hn submit text --title "Ask HN: What is your favorite CLI tool?" --body "Looking for recommendations from the community."

# Submit a Show HN post
postcli hn submit text --title "Show HN: PostCLI" --body "A CLI toolkit for social platforms. Supports HN, Substack, and more."
```

## Requirements

- Authentication is required for all submit commands
- Run `postcli hn auth login` before submitting
- HN rate-limits submissions; you may need to wait between posts
- Duplicate URLs are rejected; HN will suggest the existing submission

## Link Submission

| Flag | Description |
|------|-------------|
| `-t, --title <title>` | Story title (required) |
| `-u, --url <url>` | URL to submit (required) |

## Text Post Submission

| Flag | Description |
|------|-------------|
| `-t, --title <title>` | Story title (required). Prefix with "Ask HN:" or "Show HN:" as appropriate. |
| `-b, --body <text>` | Post body text (required) |

## Notes

- After submitting, check https://news.ycombinator.com/newest to verify your post
- JSON output is supported with `--json` flag
