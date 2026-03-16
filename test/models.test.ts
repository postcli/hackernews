import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Story, Comment, User } from '../src/lib/models.js';
import type { HNItem, HNUser } from '../src/lib/types.js';

describe('Story', () => {
  const mockItem: HNItem = {
    id: 12345,
    type: 'story',
    title: 'Show HN: A new CLI tool',
    url: 'https://example.com/tool',
    by: 'testuser',
    time: 1700000000,
    score: 42,
    descendants: 10,
    kids: [100, 200, 300],
  };

  it('constructs from HNItem with all fields', () => {
    const story = new Story(mockItem);
    assert.equal(story.id, 12345);
    assert.equal(story.title, 'Show HN: A new CLI tool');
    assert.equal(story.url, 'https://example.com/tool');
    assert.equal(story.by, 'testuser');
    assert.equal(story.score, 42);
    assert.equal(story.commentCount, 10);
    assert.deepEqual(story.childIds, [100, 200, 300]);
    assert.equal(story.hnUrl, 'https://news.ycombinator.com/item?id=12345');
    assert.ok(story.publishedAt instanceof Date);
    assert.equal(story.publishedAt.getTime(), 1700000000 * 1000);
  });

  it('handles missing optional fields with defaults', () => {
    const minimal: HNItem = { id: 1, type: 'story' };
    const story = new Story(minimal);
    assert.equal(story.title, '');
    assert.equal(story.url, undefined);
    assert.equal(story.text, undefined);
    assert.equal(story.by, '[deleted]');
    assert.equal(story.score, 0);
    assert.equal(story.commentCount, 0);
    assert.deepEqual(story.childIds, []);
  });

  it('toData() returns a plain object', () => {
    const story = new Story(mockItem);
    const data = story.toData();
    assert.equal(data.id, 12345);
    assert.equal(data.title, 'Show HN: A new CLI tool');
    assert.equal(data.url, 'https://example.com/tool');
    assert.equal(data.by, 'testuser');
    assert.equal(data.score, 42);
    assert.equal(data.commentCount, 10);
    assert.equal(data.hnUrl, 'https://news.ycombinator.com/item?id=12345');
    assert.ok(data.publishedAt instanceof Date);
    // toData() should not include childIds
    assert.equal('childIds' in data, false);
  });

  it('handles text-only stories (Ask HN)', () => {
    const ask: HNItem = {
      id: 99,
      type: 'story',
      title: 'Ask HN: What is your favorite tool?',
      text: 'I am curious about your workflow.',
      by: 'curious',
      time: 1700000000,
      score: 5,
      descendants: 3,
    };
    const story = new Story(ask);
    assert.equal(story.url, undefined);
    assert.equal(story.text, 'I am curious about your workflow.');
  });
});

describe('Comment', () => {
  const mockItem: HNItem = {
    id: 500,
    type: 'comment',
    by: 'commenter',
    text: 'Great post!',
    time: 1700001000,
    parent: 12345,
    kids: [501, 502],
  };

  it('constructs from HNItem with all fields', () => {
    const comment = new Comment(mockItem);
    assert.equal(comment.id, 500);
    assert.equal(comment.by, 'commenter');
    assert.equal(comment.text, 'Great post!');
    assert.equal(comment.parentId, 12345);
    assert.deepEqual(comment.childIds, [501, 502]);
    assert.equal(comment.dead, false);
    assert.ok(comment.publishedAt instanceof Date);
  });

  it('handles missing fields with defaults', () => {
    const minimal: HNItem = { id: 2, type: 'comment' };
    const comment = new Comment(minimal);
    assert.equal(comment.by, '[deleted]');
    assert.equal(comment.text, '');
    assert.equal(comment.parentId, 0);
    assert.deepEqual(comment.childIds, []);
    assert.equal(comment.dead, false);
  });

  it('handles dead comments', () => {
    const dead: HNItem = { id: 3, type: 'comment', dead: true };
    const comment = new Comment(dead);
    assert.equal(comment.dead, true);
  });

  it('toData() returns a plain object with all fields', () => {
    const comment = new Comment(mockItem);
    const data = comment.toData();
    assert.equal(data.id, 500);
    assert.equal(data.by, 'commenter');
    assert.equal(data.text, 'Great post!');
    assert.equal(data.parentId, 12345);
    assert.deepEqual(data.childIds, [501, 502]);
    assert.equal(data.dead, false);
    assert.ok(data.publishedAt instanceof Date);
  });
});

describe('User', () => {
  const mockUser: HNUser = {
    id: 'pg',
    created: 1160418111,
    karma: 157236,
    about: 'Bug fixer.',
    submitted: [1, 2, 3, 4, 5],
  };

  it('constructs from HNUser with all fields', () => {
    const user = new User(mockUser);
    assert.equal(user.id, 'pg');
    assert.equal(user.karma, 157236);
    assert.equal(user.about, 'Bug fixer.');
    assert.equal(user.submittedCount, 5);
    assert.ok(user.createdAt instanceof Date);
    assert.equal(user.createdAt.getTime(), 1160418111 * 1000);
  });

  it('handles missing optional fields', () => {
    const minimal: HNUser = { id: 'newuser', created: 1700000000, karma: 1 };
    const user = new User(minimal);
    assert.equal(user.about, undefined);
    assert.equal(user.submittedCount, 0);
  });

  it('toData() returns a plain object', () => {
    const user = new User(mockUser);
    const data = user.toData();
    assert.equal(data.id, 'pg');
    assert.equal(data.karma, 157236);
    assert.equal(data.about, 'Bug fixer.');
    assert.equal(data.submittedCount, 5);
    assert.ok(data.createdAt instanceof Date);
  });
});
