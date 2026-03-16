import Database from 'better-sqlite3';
import { resolve } from 'path';
import { getConfigDir } from '../../client.js';
import type { HackerNewsClient } from '../../lib/hackernews.js';

export interface Automation {
  id: number;
  name: string;
  trigger: AutoTrigger;
  actions: AutoAction[];
  enabled: boolean;
  lastRun: string | null;
  runCount: number;
}

export type AutoTrigger =
  | { type: 'keyword_match'; keywords: string[] }
  | { type: 'new_from_user'; usernames: string[] }
  | { type: 'cron'; intervalMinutes: number };

export type AutoAction =
  | { type: 'upvote' }
  | { type: 'comment'; text: string }
  | { type: 'log' };

interface AutomationRow {
  id: number;
  name: string;
  trigger_json: string;
  actions_json: string;
  enabled: number;
  last_run: string | null;
  run_count: number;
}

export class AutomationEngine {
  private db: Database.Database;
  private client: HackerNewsClient;
  private timers: Map<number, ReturnType<typeof setInterval>> = new Map();

  constructor(client: HackerNewsClient, dbPath?: string) {
    this.client = client;
    this.db = new Database(dbPath ?? resolve(getConfigDir(), 'hn-automations.db'));
    this.migrate();
  }

  private migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS automations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        trigger_json TEXT NOT NULL,
        actions_json TEXT NOT NULL,
        enabled INTEGER DEFAULT 1,
        last_run TEXT,
        run_count INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS processed (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_id INTEGER NOT NULL,
        automation_id INTEGER NOT NULL,
        processed_at TEXT DEFAULT (datetime('now')),
        UNIQUE(entity_id, automation_id)
      );
    `);
  }

  private rowToAutomation(row: AutomationRow): Automation {
    return {
      id: row.id,
      name: row.name,
      trigger: JSON.parse(row.trigger_json),
      actions: JSON.parse(row.actions_json),
      enabled: !!row.enabled,
      lastRun: row.last_run,
      runCount: row.run_count,
    };
  }

  list(): Automation[] {
    const rows = this.db.prepare('SELECT * FROM automations ORDER BY id').all() as AutomationRow[];
    return rows.map((r) => this.rowToAutomation(r));
  }

  get(id: number): Automation | null {
    const row = this.db.prepare('SELECT * FROM automations WHERE id = ?').get(id) as AutomationRow | undefined;
    return row ? this.rowToAutomation(row) : null;
  }

  create(name: string, trigger: AutoTrigger, actions: AutoAction[]): Automation {
    const stmt = this.db.prepare(
      'INSERT INTO automations (name, trigger_json, actions_json) VALUES (?, ?, ?)'
    );
    const result = stmt.run(name, JSON.stringify(trigger), JSON.stringify(actions));
    return this.get(result.lastInsertRowid as number)!;
  }

  toggle(id: number): boolean {
    const auto = this.get(id);
    if (!auto) return false;
    const newEnabled = auto.enabled ? 0 : 1;
    this.db.prepare('UPDATE automations SET enabled = ? WHERE id = ?').run(newEnabled, id);
    if (!newEnabled) this.stopTimer(id);
    return true;
  }

  remove(id: number): boolean {
    this.stopTimer(id);
    this.db.prepare('DELETE FROM processed WHERE automation_id = ?').run(id);
    const result = this.db.prepare('DELETE FROM automations WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private isProcessed(entityId: number, automationId: number): boolean {
    const row = this.db.prepare(
      'SELECT 1 FROM processed WHERE entity_id = ? AND automation_id = ?'
    ).get(entityId, automationId);
    return !!row;
  }

  private markProcessed(entityId: number, automationId: number) {
    this.db.prepare(
      'INSERT OR IGNORE INTO processed (entity_id, automation_id) VALUES (?, ?)'
    ).run(entityId, automationId);
  }

  private updateRunStats(id: number) {
    this.db.prepare(
      "UPDATE automations SET last_run = datetime('now'), run_count = run_count + 1 WHERE id = ?"
    ).run(id);
  }

  async runOnce(id: number): Promise<{ executed: number; errors: string[] }> {
    const auto = this.get(id);
    if (!auto) return { executed: 0, errors: ['Automation not found'] };

    let executed = 0;
    const errors: string[] = [];

    try {
      switch (auto.trigger.type) {
        case 'keyword_match':
          executed += await this.handleKeywordMatch(auto, errors);
          break;
        case 'new_from_user':
          executed += await this.handleNewFromUser(auto, errors);
          break;
        case 'cron':
          for (const action of auto.actions) {
            await this.executeAction(action, {});
            executed++;
          }
          break;
      }
    } catch (err: any) {
      errors.push(err.message);
    }

    if (executed > 0) this.updateRunStats(id);
    return { executed, errors };
  }

  private async handleKeywordMatch(auto: Automation, errors: string[]): Promise<number> {
    let executed = 0;
    const keywords = (auto.trigger as any).keywords ?? [];
    if (!keywords.length) return 0;

    const stories = await this.client.listStories({ type: 'new', limit: 30 });

    for (const story of stories) {
      if (this.isProcessed(story.id, auto.id)) continue;

      const title = story.title.toLowerCase();
      const matches = keywords.some((kw: string) => title.includes(kw.toLowerCase()));
      if (!matches) continue;

      for (const action of auto.actions) {
        try {
          await this.executeAction(action, { storyId: story.id });
          executed++;
        } catch (err: any) {
          errors.push(`${action.type}: ${err.message}`);
        }
      }
      this.markProcessed(story.id, auto.id);
    }
    return executed;
  }

  private async handleNewFromUser(auto: Automation, errors: string[]): Promise<number> {
    let executed = 0;
    const usernames = (auto.trigger as any).usernames ?? [];

    for (const username of usernames) {
      try {
        const results = await this.client.search('', {
          limit: 10,
          sortByDate: true,
          tags: `story,author_${username}`,
        });

        for (const story of results) {
          if (this.isProcessed(story.id, auto.id)) continue;

          for (const action of auto.actions) {
            try {
              await this.executeAction(action, { storyId: story.id });
              executed++;
            } catch (err: any) {
              errors.push(`${action.type}: ${err.message}`);
            }
          }
          this.markProcessed(story.id, auto.id);
        }
      } catch (err: any) {
        errors.push(`fetch ${username}: ${err.message}`);
      }
    }
    return executed;
  }

  private async executeAction(
    action: AutoAction,
    ctx: { storyId?: number; commentId?: number }
  ) {
    switch (action.type) {
      case 'upvote':
        if (ctx.storyId) await this.client.upvote(ctx.storyId);
        else if (ctx.commentId) await this.client.upvote(ctx.commentId);
        break;
      case 'comment':
        if (ctx.storyId) await this.client.comment(ctx.storyId, action.text);
        break;
      case 'log':
        break;
    }
  }

  startAll() {
    for (const auto of this.list()) {
      if (auto.enabled && auto.trigger.type === 'cron') {
        this.startTimer(auto);
      }
    }
  }

  private startTimer(auto: Automation) {
    if (this.timers.has(auto.id)) return;
    const interval = ((auto.trigger as any).intervalMinutes ?? 30) * 60 * 1000;
    const timer = setInterval(() => {
      this.runOnce(auto.id).catch(() => {});
    }, interval);
    this.timers.set(auto.id, timer);
  }

  private stopTimer(id: number) {
    const timer = this.timers.get(id);
    if (timer) {
      clearInterval(timer);
      this.timers.delete(id);
    }
  }

  stopAll() {
    for (const [id] of this.timers) {
      this.stopTimer(id);
    }
  }

  close() {
    this.stopAll();
    this.db.close();
  }

  static PRESETS = [
    {
      name: 'Auto-upvote keyword stories',
      trigger: { type: 'keyword_match' as const, keywords: [] },
      actions: [{ type: 'upvote' as const }],
      requiresInput: 'keywords' as const,
    },
    {
      name: 'Auto-upvote stories from user',
      trigger: { type: 'new_from_user' as const, usernames: [] },
      actions: [{ type: 'upvote' as const }],
      requiresInput: 'usernames' as const,
    },
    {
      name: 'Upvote + comment on keyword stories',
      trigger: { type: 'keyword_match' as const, keywords: [] },
      actions: [
        { type: 'upvote' as const },
        { type: 'comment' as const, text: '' },
      ],
      requiresInput: 'keywords' as const,
    },
  ];
}
