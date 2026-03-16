/**
 * Integration tests for write operations.
 * These require a valid HN_COOKIE env var.
 * Destructive operations (upvote, comment, submit) are skipped to avoid side effects.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert';

let client: any;
const cookie = process.env.HN_COOKIE;
const skipAll = !cookie;

before(async () => {
  if (skipAll) return;
  const { HackerNewsClient } = await import('../../src/lib/hackernews.js');
  client = new HackerNewsClient({ cookie });
});

describe('Integration: write operations', { skip: skipAll }, () => {
  it('testAuth returns ok:true with username', async () => {
    const result = await client.testAuth();
    assert.strictEqual(result.ok, true, 'Should be authenticated');
    assert.ok(typeof result.username === 'string', 'Should return username');
    assert.ok(result.username.length > 0, 'Username should not be empty');
  });

  it('upvote is available but skipped to avoid side effects', { skip: 'Skipping to avoid actually upvoting in tests' }, () => {
    // Would call: await client.upvote(someItemId);
    assert.ok(typeof client.upvote === 'function', 'upvote method should exist');
  });

  it('comment is available but skipped to avoid side effects', { skip: 'Skipping to avoid actually commenting in tests' }, () => {
    // Would call: await client.comment(someItemId, 'test comment');
    assert.ok(typeof client.comment === 'function', 'comment method should exist');
  });

  it('submit is available but skipped to avoid side effects', { skip: 'Skipping to avoid actually submitting in tests' }, () => {
    // Would call: await client.submit({ title: 'Test', url: 'https://example.com' });
    assert.ok(typeof client.submit === 'function', 'submit method should exist');
  });
});
