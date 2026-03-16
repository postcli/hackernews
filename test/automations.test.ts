import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { AutomationEngine } from '../src/cli/automations/engine.js';
import type { AutoTrigger, AutoAction } from '../src/cli/automations/engine.js';

// Minimal mock client that satisfies the HackerNewsClient interface enough for engine CRUD
const mockClient = {} as any;

describe('AutomationEngine CRUD', () => {
  let engine: AutomationEngine;
  const dbPath = `/tmp/hn-test-automations-${Date.now()}.db`;

  beforeEach(() => {
    engine = new AutomationEngine(mockClient, dbPath + Math.random());
  });

  afterEach(() => {
    engine.close();
  });

  it('list returns empty array initially', () => {
    assert.deepStrictEqual(engine.list(), []);
  });

  it('create returns automation with correct fields', () => {
    const trigger: AutoTrigger = { type: 'keyword_match', keywords: ['rust'] };
    const actions: AutoAction[] = [{ type: 'upvote' }];
    const auto = engine.create('Test Auto', trigger, actions);

    assert.strictEqual(auto.name, 'Test Auto');
    assert.deepStrictEqual(auto.trigger, trigger);
    assert.deepStrictEqual(auto.actions, actions);
    assert.strictEqual(auto.enabled, true);
    assert.strictEqual(auto.runCount, 0);
    assert.strictEqual(auto.lastRun, null);
    assert.ok(auto.id > 0);
  });

  it('list returns created automations', () => {
    engine.create('A', { type: 'keyword_match', keywords: ['a'] }, [{ type: 'log' }]);
    engine.create('B', { type: 'cron', intervalMinutes: 30 }, [{ type: 'log' }]);

    const items = engine.list();
    assert.strictEqual(items.length, 2);
    assert.strictEqual(items[0].name, 'A');
    assert.strictEqual(items[1].name, 'B');
  });

  it('get returns automation by id', () => {
    const created = engine.create('Find Me', { type: 'keyword_match', keywords: ['test'] }, [{ type: 'log' }]);
    const found = engine.get(created.id);

    assert.ok(found);
    assert.strictEqual(found!.id, created.id);
    assert.strictEqual(found!.name, 'Find Me');
  });

  it('get returns null for non-existent id', () => {
    assert.strictEqual(engine.get(999), null);
  });

  it('toggle flips enabled state', () => {
    const auto = engine.create('Toggle Test', { type: 'keyword_match', keywords: ['x'] }, [{ type: 'log' }]);
    assert.strictEqual(auto.enabled, true);

    engine.toggle(auto.id);
    assert.strictEqual(engine.get(auto.id)!.enabled, false);

    engine.toggle(auto.id);
    assert.strictEqual(engine.get(auto.id)!.enabled, true);
  });

  it('toggle returns false for non-existent id', () => {
    assert.strictEqual(engine.toggle(999), false);
  });

  it('remove deletes automation and its processed records', () => {
    const auto = engine.create('Remove Me', { type: 'keyword_match', keywords: ['y'] }, [{ type: 'log' }]);
    assert.strictEqual(engine.list().length, 1);

    const removed = engine.remove(auto.id);
    assert.strictEqual(removed, true);
    assert.strictEqual(engine.list().length, 0);
    assert.strictEqual(engine.get(auto.id), null);
  });

  it('remove returns false for non-existent id', () => {
    assert.strictEqual(engine.remove(999), false);
  });

  it('creates automation with new_from_user trigger and usernames', () => {
    const trigger: AutoTrigger = { type: 'new_from_user', usernames: ['pg', 'dang'] };
    const auto = engine.create('Watch users', trigger, [{ type: 'upvote' }]);

    assert.strictEqual(auto.trigger.type, 'new_from_user');
    assert.deepStrictEqual((auto.trigger as any).usernames, ['pg', 'dang']);
  });

  it('creates automation with cron trigger', () => {
    const trigger: AutoTrigger = { type: 'cron', intervalMinutes: 15 };
    const auto = engine.create('Periodic check', trigger, [{ type: 'log' }]);

    assert.strictEqual(auto.trigger.type, 'cron');
    assert.strictEqual((auto.trigger as any).intervalMinutes, 15);
  });

  it('creates automation with multiple actions', () => {
    const actions: AutoAction[] = [
      { type: 'upvote' },
      { type: 'comment', text: 'Nice!' },
      { type: 'log' },
    ];
    const auto = engine.create('Multi action', { type: 'keyword_match', keywords: ['ai'] }, actions);

    assert.strictEqual(auto.actions.length, 3);
    assert.strictEqual(auto.actions[0].type, 'upvote');
    assert.strictEqual(auto.actions[1].type, 'comment');
    assert.strictEqual((auto.actions[1] as any).text, 'Nice!');
    assert.strictEqual(auto.actions[2].type, 'log');
  });
});

describe('AutomationEngine presets', () => {
  it('PRESETS array has entries', () => {
    assert.ok(AutomationEngine.PRESETS.length >= 3);
  });

  it('each preset has name, trigger, and actions', () => {
    for (const preset of AutomationEngine.PRESETS) {
      assert.ok(preset.name.length > 0, `Preset should have name`);
      assert.ok(preset.trigger.type, `Preset "${preset.name}" should have trigger type`);
      assert.ok(Array.isArray(preset.actions), `Preset "${preset.name}" should have actions array`);
      assert.ok(preset.actions.length > 0, `Preset "${preset.name}" should have at least one action`);
    }
  });

  it('presets requiring input have requiresInput field', () => {
    const needInput = AutomationEngine.PRESETS.filter((p) => 'requiresInput' in p);
    for (const preset of needInput) {
      const ri = (preset as any).requiresInput;
      assert.ok(ri === 'keywords' || ri === 'usernames', `Invalid requiresInput: ${ri}`);
    }
  });
});
