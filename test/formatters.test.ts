import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  stripHtml,
  timeAgo,
  formatDate,
  formatStory,
  formatComment,
  formatUser,
} from '../src/cli/formatters.js';

describe('stripHtml', () => {
  it('converts <p> tags to newlines', () => {
    assert.ok(stripHtml('Hello<p>World').includes('Hello\nWorld'));
  });

  it('converts <br> tags to newlines', () => {
    assert.ok(stripHtml('Line1<br>Line2').includes('Line1\nLine2'));
    assert.ok(stripHtml('Line1<br/>Line2').includes('Line1\nLine2'));
    assert.ok(stripHtml('Line1<br />Line2').includes('Line1\nLine2'));
  });

  it('converts links to text (url) format', () => {
    const result = stripHtml('<a href="https://example.com">click here</a>');
    assert.ok(result.includes('click here'));
    assert.ok(result.includes('https://example.com'));
  });

  it('converts code blocks', () => {
    const result = stripHtml('<pre><code>const x = 1;</code></pre>');
    assert.ok(result.includes('const x = 1;'));
  });

  it('converts inline code', () => {
    const result = stripHtml('Use <code>npm install</code> to install');
    assert.ok(result.includes('`npm install`'));
  });

  it('decodes HTML entities', () => {
    assert.equal(stripHtml('&amp;'), '&');
    assert.equal(stripHtml('&lt;'), '<');
    assert.equal(stripHtml('&gt;'), '>');
    assert.equal(stripHtml('&quot;'), '"');
    assert.equal(stripHtml('&#x27;'), "'");
    assert.equal(stripHtml('&#x2F;'), '/');
  });

  it('strips remaining HTML tags', () => {
    assert.equal(stripHtml('<b>bold</b>'), 'bold');
    assert.equal(stripHtml('<div>content</div>'), 'content');
  });

  it('collapses excessive newlines', () => {
    const result = stripHtml('a<p><p><p>b');
    assert.ok(!result.includes('\n\n\n'));
  });

  it('trims whitespace', () => {
    assert.equal(stripHtml('  hello  '), 'hello');
  });

  it('returns empty string for empty input', () => {
    assert.equal(stripHtml(''), '');
  });
});

describe('timeAgo', () => {
  it('shows seconds for recent times', () => {
    const date = new Date(Date.now() - 30 * 1000);
    const result = timeAgo(date);
    assert.match(result, /\d+s ago/);
  });

  it('shows minutes', () => {
    const date = new Date(Date.now() - 5 * 60 * 1000);
    const result = timeAgo(date);
    assert.match(result, /\d+m ago/);
  });

  it('shows hours', () => {
    const date = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const result = timeAgo(date);
    assert.match(result, /\d+h ago/);
  });

  it('shows days', () => {
    const date = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const result = timeAgo(date);
    assert.match(result, /\d+d ago/);
  });
});

describe('formatDate', () => {
  it('formats a date in en-US short month format', () => {
    const date = new Date('2024-06-15T12:00:00Z');
    const result = formatDate(date);
    assert.ok(result.includes('Jun'), `Expected "Jun" in "${result}"`);
    assert.ok(result.includes('15'), `Expected "15" in "${result}"`);
    assert.ok(result.includes('2024'), `Expected "2024" in "${result}"`);
  });
});

describe('formatStory', () => {
  const story = {
    id: 12345,
    title: 'Test Story Title',
    url: 'https://example.com/article',
    by: 'testuser',
    score: 100,
    commentCount: 25,
    publishedAt: new Date(Date.now() - 3600 * 1000),
    hnUrl: 'https://news.ycombinator.com/item?id=12345',
  };

  it('includes the title', () => {
    const result = formatStory(story);
    assert.ok(result.includes('Test Story Title'));
  });

  it('includes the author', () => {
    const result = formatStory(story);
    assert.ok(result.includes('testuser'));
  });

  it('includes the score', () => {
    const result = formatStory(story);
    assert.ok(result.includes('100'));
  });

  it('includes comment count', () => {
    const result = formatStory(story);
    assert.ok(result.includes('25 comments'));
  });

  it('includes domain from URL', () => {
    const result = formatStory(story);
    assert.ok(result.includes('example.com'));
  });

  it('shows numbered prefix when index is provided', () => {
    const result = formatStory(story, 0);
    assert.ok(result.includes('1.'));
  });

  it('shows ID prefix when no index is provided', () => {
    const result = formatStory(story);
    assert.ok(result.includes('12345'));
  });

  it('handles story without URL', () => {
    const noUrl = { ...story, url: undefined };
    const result = formatStory(noUrl);
    assert.ok(result.includes('Test Story Title'));
    // Should not crash
  });
});

describe('formatComment', () => {
  const comment = {
    id: 500,
    by: 'commenter',
    text: 'This is a comment.',
    publishedAt: new Date(Date.now() - 60 * 1000),
    childIds: [501, 502],
  };

  it('includes the author', () => {
    const result = formatComment(comment);
    assert.ok(result.includes('commenter'));
  });

  it('includes the text', () => {
    const result = formatComment(comment);
    assert.ok(result.includes('This is a comment.'));
  });

  it('shows reply count', () => {
    const result = formatComment(comment);
    assert.ok(result.includes('2 replies'));
  });

  it('truncates long text to 300 chars', () => {
    const longComment = {
      ...comment,
      text: 'A'.repeat(500),
    };
    const result = formatComment(longComment);
    assert.ok(result.includes('...'));
    assert.ok(result.length < 600);
  });

  it('indents based on depth', () => {
    const result0 = formatComment(comment, 0);
    const result2 = formatComment(comment, 2);
    // Depth 2 should have more leading whitespace
    assert.ok(result2.startsWith('    '));
    assert.ok(!result0.startsWith('    '));
  });

  it('handles comment with no replies', () => {
    const noReplies = { ...comment, childIds: [] };
    const result = formatComment(noReplies);
    assert.ok(!result.includes('replies'));
  });
});

describe('formatUser', () => {
  const user = {
    id: 'pg',
    karma: 157236,
    createdAt: new Date('2006-10-09T00:00:00Z'),
    about: 'Bug fixer.',
    submittedCount: 1234,
  };

  it('includes the username', () => {
    const result = formatUser(user);
    assert.ok(result.includes('pg'));
  });

  it('includes karma', () => {
    const result = formatUser(user);
    assert.ok(result.includes('157236'));
  });

  it('includes submission count', () => {
    const result = formatUser(user);
    assert.ok(result.includes('1234 submissions'));
  });

  it('includes about text', () => {
    const result = formatUser(user);
    assert.ok(result.includes('Bug fixer.'));
  });

  it('handles user without about text', () => {
    const noAbout = { ...user, about: undefined };
    const result = formatUser(noAbout);
    assert.ok(result.includes('pg'));
    assert.ok(!result.includes('undefined'));
  });
});
