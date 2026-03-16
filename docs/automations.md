# Automations Reference

The automation engine runs locally, backed by SQLite. It monitors HackerNews for events and executes actions in response.

## Storage

- Database: `~/.config/postcli/hn-automations.db`
- Two tables: `automations` (rules) and `processed` (deduplication)

## Triggers

| Trigger | Description | Parameters |
|---------|-------------|------------|
| `keyword_match` | Fires when a new story title contains any of the given keywords | `keywords: string[]` |
| `new_from_user` | Fires when specific users submit a new story | `usernames: string[]` |
| `cron` | Fires on a time interval (for background polling) | `intervalMinutes: number` |

## Actions

| Action | Description | Parameters |
|--------|-------------|------------|
| `upvote` | Upvote the story that triggered the event | none |
| `comment` | Comment on the story with a text message | `text: string` |
| `log` | No-op placeholder for logging | none |

## Presets

Three built-in presets are available:

| # | Name | Trigger | Actions |
|---|------|---------|---------|
| 1 | Auto-upvote keyword stories | `keyword_match(keywords)` | `upvote` |
| 2 | Auto-upvote stories from user | `new_from_user(usernames)` | `upvote` |
| 3 | Upvote + comment on keyword stories | `keyword_match(keywords)` | `upvote`, `comment(text)` |

## CLI Usage

```bash
# List all automations
postcli-hn auto list

# Show available presets
postcli-hn auto presets

# Create from preset 1
postcli-hn auto create "Upvote AI stories" --preset 1

# Create from preset 2
postcli-hn auto create "Track dang" --preset 2

# Toggle on/off
postcli-hn auto toggle 1

# Run manually
postcli-hn auto run 1

# Delete
postcli-hn auto remove 1
```

## How It Works

### Execution Flow

1. **Trigger evaluation** - The engine fetches new stories or user submissions depending on the trigger type.
2. **Deduplication** - Each story ID is checked against the `processed` table. Already-seen stories are skipped.
3. **Action execution** - For each new matching story, all configured actions run sequentially.
4. **Mark processed** - The story is recorded in the `processed` table with its automation ID to prevent duplicate processing.
5. **Stats update** - The automation's `run_count` and `last_run` timestamp are updated.

### Deduplication

The `processed` table stores `(entity_id, automation_id)` pairs with a unique constraint. This means:

- The same story is only processed once per automation.
- Different automations can independently process the same story.
- Deduplication persists across runs (stored in SQLite).
- Deleting an automation also removes its processed entries.

### Trigger Details

**keyword_match**: Fetches the 30 most recent stories (`new` type) and checks each title against the configured `keywords[]` list (case-insensitive). Each unseen matching story triggers the configured actions.

**new_from_user**: For each configured username, searches Algolia for their recent story submissions (`story,author_{username}`). Each unseen story triggers actions.

**cron**: When used with `startAll()`, creates an interval timer that calls `runOnce()` at the configured frequency. The cron trigger executes its actions without fetching any feed data.

### Background Polling

The `startAll()` method starts interval timers for all enabled cron-type automations. The `stopAll()` method clears all timers. Use `auto run <id>` for on-demand execution.

## Creating Custom Automations

Presets 1 and 3 ship with empty `keywords[]` arrays, and preset 2 ships with an empty `usernames[]` array. After creating them, edit the SQLite database directly to customize:

```bash
sqlite3 ~/.config/postcli/hn-automations.db

-- View current automations
SELECT id, name, trigger_json, actions_json FROM automations;

-- Update keywords for a "keyword_match" automation
UPDATE automations
SET trigger_json = '{"type":"keyword_match","keywords":["rust","zig","llm"]}'
WHERE id = 1;

-- Update usernames for a "new_from_user" automation
UPDATE automations
SET trigger_json = '{"type":"new_from_user","usernames":["pg","dang"]}'
WHERE id = 2;

-- Create a fully custom automation
INSERT INTO automations (name, trigger_json, actions_json)
VALUES (
  'Upvote and comment on Rust stories',
  '{"type":"keyword_match","keywords":["rust","rustlang"]}',
  '[{"type":"upvote"},{"type":"comment","text":"Interesting!"}]'
);
```

## Programmatic Usage

```typescript
import { HackerNewsClient } from '@postcli/hackernews/client';
import { AutomationEngine } from '@postcli/hackernews';

const client = new HackerNewsClient({ cookie: '...' });
const engine = new AutomationEngine(client);

// Create
const auto = engine.create(
  'My rule',
  { type: 'keyword_match', keywords: ['typescript'] },
  [{ type: 'upvote' }]
);

// Run
const result = await engine.runOnce(auto.id);
console.log(`Executed ${result.executed} actions, ${result.errors.length} errors`);

// Cleanup
engine.close();
```
