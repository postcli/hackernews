import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HttpClient } from '../src/lib/http.js';

describe('HttpClient', () => {
  it('constructs with default config', () => {
    const client = new HttpClient({});
    assert.equal(client.isAuthenticated(), false);
  });

  it('constructs with empty cookie', () => {
    const client = new HttpClient({ cookie: '' });
    assert.equal(client.isAuthenticated(), false);
  });

  it('reports authenticated when cookie is set', () => {
    const client = new HttpClient({ cookie: 'user&abc123' });
    assert.equal(client.isAuthenticated(), true);
  });

  it('accepts custom maxRequestsPerSecond', () => {
    // Should not throw
    const client = new HttpClient({ maxRequestsPerSecond: 5 });
    assert.equal(client.isAuthenticated(), false);
  });

  it('isAuthenticated returns false for undefined cookie', () => {
    const client = new HttpClient({ cookie: undefined });
    assert.equal(client.isAuthenticated(), false);
  });
});
