import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const CLI_ENTRY = resolve(import.meta.dirname, '../../src/cli/index.ts');

function run(...args: string[]): string {
  return execFileSync('node', ['--import', 'tsx', CLI_ENTRY, ...args], {
    encoding: 'utf-8',
    timeout: 10000,
    env: { ...process.env, NODE_NO_WARNINGS: '1' },
  });
}

describe('CLI smoke tests', () => {
  it('postcli-hn --help shows usage', () => {
    const output = run('--help');
    assert.ok(output.includes('postcli-hn'), 'Should show program name');
    assert.ok(output.includes('HackerNews'), 'Should mention HackerNews');
  });

  it('postcli-hn --version shows a version', () => {
    const output = run('--version');
    assert.match(output.trim(), /^\d+\.\d+\.\d+/, 'Should print a semver version');
  });

  it('postcli-hn stories --help shows stories commands', () => {
    const output = run('stories', '--help');
    assert.ok(output.includes('list'), 'Should show list subcommand');
    assert.ok(output.includes('get'), 'Should show get subcommand');
    assert.ok(output.includes('past'), 'Should show past subcommand');
    assert.ok(output.includes('upvote'), 'Should show upvote subcommand');
  });

  it('postcli-hn comments --help shows comments commands', () => {
    const output = run('comments', '--help');
    assert.ok(output.includes('list'), 'Should show list subcommand');
    assert.ok(output.includes('get'), 'Should show get subcommand');
    assert.ok(output.includes('reply'), 'Should show reply subcommand');
    assert.ok(output.includes('upvote'), 'Should show upvote subcommand');
  });

  it('postcli-hn auth --help shows auth commands', () => {
    const output = run('auth', '--help');
    assert.ok(output.includes('login'), 'Should show login subcommand');
    assert.ok(output.includes('setup'), 'Should show setup subcommand');
    assert.ok(output.includes('test'), 'Should show test subcommand');
    assert.ok(output.includes('logout'), 'Should show logout subcommand');
  });

  it('postcli-hn user --help shows user commands', () => {
    const output = run('user', '--help');
    assert.ok(output.includes('get'), 'Should show get subcommand');
  });

  it('postcli-hn submit --help shows submit commands', () => {
    const output = run('submit', '--help');
    assert.ok(output.includes('link'), 'Should show link subcommand');
    assert.ok(output.includes('text'), 'Should show text subcommand');
  });

  it('postcli-hn search --help shows search commands', () => {
    const output = run('search', '--help');
    assert.ok(output.includes('query'), 'Should show query subcommand');
  });
});
