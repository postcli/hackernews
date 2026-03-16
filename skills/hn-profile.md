---
name: hn-profile
description: View HackerNews user profiles via CLI
---

# HackerNews Profiles

## Commands

- `postcli hn user get <username>`

## Examples

```bash
# View a user profile
postcli hn user get pg
postcli hn user get dang

# JSON output
postcli hn user get pg --json
postcli hn user get pg --json | jq '.karma'
```

## JSON Fields

id, karma, createdAt, about, submittedCount

## Output

The formatted output shows:
- Username and karma score
- Join date
- Total submission count
- About text (if set), with HTML stripped

## Notes

- No authentication is required to view profiles
- The `submittedCount` field shows the total number of stories and comments by the user
- The `about` field may contain HTML; the CLI strips it for display, and `--json` returns the raw text
