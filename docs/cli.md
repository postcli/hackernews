# CLI Command Reference

Full reference for all `postcli-hn` commands. Every command supports `--json` for machine-readable output.

## Global Options

| Flag | Description |
|------|-------------|
| `-j, --json` | Output as JSON (for scripts and AI agents) |
| `-V, --version` | Print version |
| `-h, --help` | Show help |

## auth

Manage HackerNews authentication.

### auth login

Login with your HN username and password.

```bash
postcli-hn auth login
postcli-hn auth login -u myuser -p mypassword
```

| Flag | Description |
|------|-------------|
| `-u, --user <username>` | HN username (skips prompt) |
| `-p, --password <password>` | HN password (skips prompt) |

### auth setup

Manually paste a user cookie from browser DevTools.

```bash
postcli-hn auth setup
```

Follow the prompts to paste your `user` cookie value. The cookie is validated before saving.

### auth test

Test if the current stored credentials are valid.

```bash
postcli-hn auth test
# Authenticated as myuser
```

### auth logout

Remove stored HN credentials from `~/.config/postcli/.env`.

```bash
postcli-hn auth logout
```

## stories

Browse HackerNews stories.

### stories list

List stories by type.

```bash
postcli-hn stories list
postcli-hn stories list --type ask --limit 10
postcli-hn stories list --type show --offset 30 --limit 10
postcli-hn stories list --type job --json
```

| Flag | Description | Default |
|------|-------------|---------|
| `-t, --type <type>` | Story type: top, new, best, ask, show, job | top |
| `-l, --limit <n>` | Number of stories to return | 30 |
| `-o, --offset <n>` | Offset for pagination | 0 |

### stories get

Get a single story by ID with full details.

```bash
postcli-hn stories get 42069420
postcli-hn stories get 42069420 --json
```

### stories past

List yesterday's top stories ranked by score (via Algolia front_page).

```bash
postcli-hn stories past
postcli-hn stories past --limit 10
postcli-hn stories past --json
```

| Flag | Description | Default |
|------|-------------|---------|
| `-l, --limit <n>` | Number of stories | 30 |

### stories upvote

Upvote a story. Requires authentication.

```bash
postcli-hn stories upvote 42069420
```

## comments

Browse and reply to comments.

### comments list

List comments on a story.

```bash
postcli-hn comments list 42069420
postcli-hn comments list 42069420 --limit 5
postcli-hn comments list 42069420 --recursive
postcli-hn comments list 42069420 --json
```

| Flag | Description | Default |
|------|-------------|---------|
| `-l, --limit <n>` | Number of top-level comments | 20 |
| `-r, --recursive` | Include reply threads | false |

### comments get

Get a single comment by ID.

```bash
postcli-hn comments get 42069500
postcli-hn comments get 42069500 --json
```

### comments reply

Reply to a story or comment. Requires authentication.

```bash
postcli-hn comments reply 42069420 "Great article, thanks for sharing!"
```

### comments upvote

Upvote a comment. Requires authentication.

```bash
postcli-hn comments upvote 42069500
```

## user

User profiles.

### user get

Get a user profile by username.

```bash
postcli-hn user get pg
postcli-hn user get dang --json
```

JSON output includes: id, karma, createdAt, about, submittedCount.

## submit

Submit stories to HN. All submit commands require authentication.

### submit link

Submit a link.

```bash
postcli-hn submit link --title "My Project" --url "https://example.com/project"
```

| Flag | Description |
|------|-------------|
| `-t, --title <title>` | Story title (required) |
| `-u, --url <url>` | URL to submit (required) |

### submit text

Submit a text post (Ask HN, Show HN, etc.).

```bash
postcli-hn submit text --title "Ask HN: What is your favorite CLI tool?" --body "I am looking for recommendations."
postcli-hn submit text --title "Show HN: PostCLI" --body "A CLI for social platforms."
```

| Flag | Description |
|------|-------------|
| `-t, --title <title>` | Story title (required) |
| `-b, --body <text>` | Post body text (required) |

## search

Search HN stories via Algolia.

### search query

Search stories by keyword.

```bash
postcli-hn search query "rust programming"
postcli-hn search query "typescript" --limit 5
postcli-hn search query "AI agents" --by-date
postcli-hn search query "favorite tools" --ask
postcli-hn search query "weekend project" --show
postcli-hn search query "rust" --json | jq '.[0].title'
```

| Flag | Description | Default |
|------|-------------|---------|
| `-l, --limit <n>` | Number of results | 20 |
| `-d, --by-date` | Sort by date instead of relevance | false |
| `--ask` | Search only Ask HN posts | false |
| `--show` | Search only Show HN posts | false |

## JSON Output

All commands support `--json` for pipe-friendly output:

```bash
# Get top stories as JSON
postcli-hn stories list --json | jq '.[0]'

# Get a user's karma
postcli-hn user get pg --json | jq '.karma'

# Search and extract titles
postcli-hn search query "rust" --json | jq '.[].title'
```

## Using with PostCLI

When installed as a PostCLI plugin, all commands are available under the `hn` namespace:

```bash
postcli hn stories list
postcli hn auth login
postcli hn search query "AI"
```
