/**
 * Integration tests for read operations.
 * These hit the real HN Firebase and Algolia APIs.
 * Skipped automatically when the API is unreachable.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert';

let HackerNewsClient: any;
let client: any;
let skipAll = false;

before(async () => {
  try {
    const mod = await import('../../src/lib/hackernews.js');
    HackerNewsClient = mod.HackerNewsClient;
    client = new HackerNewsClient();

    // Quick reachability check
    await client.getItem(1);
  } catch {
    skipAll = true;
  }
});

function skip() { return skipAll; }

describe('Integration: read operations', () => {
  it('listStories returns stories with expected fields', async () => {
    if (skip()) return;
    const stories = await client.listStories({ type: 'top', limit: 5 });
    assert.ok(Array.isArray(stories), 'Should return array');
    assert.ok(stories.length > 0, 'Should have at least one story');
    const s = stories[0];
    assert.ok(s.id > 0, 'Story should have id');
    assert.ok(typeof s.title === 'string', 'Story should have title');
    assert.ok(typeof s.by === 'string', 'Story should have author');
    assert.ok(typeof s.score === 'number', 'Story should have score');
    assert.ok(s.publishedAt instanceof Date, 'publishedAt should be Date');
    assert.ok(typeof s.hnUrl === 'string', 'Story should have hnUrl');
  });

  it('getStory with item 1 (the first HN post)', async () => {
    if (skip()) return;
    const story = await client.getStory(1);
    assert.strictEqual(story.id, 1);
    assert.ok(typeof story.title === 'string', 'Should have title');
    assert.strictEqual(story.by, 'pg', 'First HN post is by pg');
  });

  it('getUser with pg (Paul Graham)', async () => {
    if (skip()) return;
    const user = await client.getUser('pg');
    assert.strictEqual(user.id, 'pg');
    assert.ok(user.karma > 0, 'pg should have positive karma');
    assert.ok(user.createdAt instanceof Date, 'createdAt should be Date');
    assert.ok(user.submittedCount > 0, 'pg should have submissions');
  });

  it('listComments on a known story', async () => {
    if (skip()) return;
    // Use a well-known story that has comments
    const stories = await client.listStories({ type: 'top', limit: 5 });
    const storyWithComments = stories.find((s: any) => s.commentCount > 0);
    if (!storyWithComments) return; // skip if no comments on top stories

    const comments = await client.listComments(storyWithComments.id, { limit: 5 });
    assert.ok(Array.isArray(comments), 'Should return array');
    if (comments.length > 0) {
      const c = comments[0];
      assert.ok(c.id > 0, 'Comment should have id');
      assert.ok(typeof c.by === 'string', 'Comment should have author');
      assert.ok(typeof c.text === 'string', 'Comment should have text');
      assert.ok(c.publishedAt instanceof Date, 'publishedAt should be Date');
    }
  });

  it('search for a common term returns results', async () => {
    if (skip()) return;
    const results = await client.search('javascript', { limit: 5 });
    assert.ok(Array.isArray(results), 'Should return array');
    assert.ok(results.length > 0, 'Should find results for "javascript"');
    const s = results[0];
    assert.ok(s.id > 0, 'Result should have id');
    assert.ok(typeof s.title === 'string', 'Result should have title');
  });

  it('listPastStories returns results', async () => {
    if (skip()) return;
    const past = await client.listPastStories({ limit: 5 });
    assert.ok(Array.isArray(past), 'Should return array');
    // Yesterday's stories might be empty on rare occasions, just check the shape
    if (past.length > 0) {
      assert.ok(past[0].id > 0, 'Story should have id');
      assert.ok(typeof past[0].title === 'string', 'Story should have title');
    }
  });

  it('listRecentComments returns results', async () => {
    if (skip()) return;
    const recent = await client.listRecentComments({ limit: 5 });
    assert.ok(Array.isArray(recent), 'Should return array');
    assert.ok(recent.length > 0, 'Should have recent comments');
    const c = recent[0];
    assert.ok(c.id > 0, 'Comment should have id');
    assert.ok(typeof c.by === 'string', 'Comment should have author');
  });
});
