import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tools } from '../src/mcp/tools.js';

describe('MCP tools schema', () => {
  it('exports a non-empty array of tools', () => {
    assert.ok(Array.isArray(tools));
    assert.ok(tools.length > 0, 'Expected at least one tool');
  });

  const expectedTools = [
    'test_connection',
    'list_stories',
    'get_story',
    'list_comments',
    'get_comment',
    'get_user',
    'search_stories',
    'list_past_stories',
    'list_recent_comments',
    'list_threads',
    'submit_link',
    'submit_text',
    'comment',
    'upvote',
  ];

  it('contains all expected tool names', () => {
    const names = tools.map((t) => t.name);
    for (const expected of expectedTools) {
      assert.ok(names.includes(expected), `Missing tool: ${expected}`);
    }
  });

  for (const tool of tools) {
    describe(`tool: ${tool.name}`, () => {
      it('has a non-empty name', () => {
        assert.ok(typeof tool.name === 'string');
        assert.ok(tool.name.length > 0);
      });

      it('has a non-empty description', () => {
        assert.ok(typeof tool.description === 'string');
        assert.ok(tool.description.length > 0);
      });

      it('has a valid zod schema', () => {
        assert.ok(tool.schema != null, 'schema should not be null');
        // Zod schemas have a .parse method
        assert.ok(typeof tool.schema.parse === 'function', 'schema should have .parse()');
        assert.ok(typeof tool.schema.shape === 'object', 'schema should have .shape');
      });

      it('has a handler function', () => {
        assert.ok(typeof tool.handler === 'function', 'handler should be a function');
      });

      it('name follows snake_case convention', () => {
        assert.match(tool.name, /^[a-z][a-z0-9_]*$/, `Tool name "${tool.name}" should be snake_case`);
      });
    });
  }
});
