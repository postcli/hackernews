import React from 'react';
import { render } from 'ink';
import { App } from './App.js';
import type { HackerNewsClient } from '../../lib/hackernews.js';

export function startTui(client: HackerNewsClient) {
  if (!process.stdin.isTTY) {
    console.error('TUI requires an interactive terminal.');
    process.exit(1);
  }
  const { waitUntilExit } = render(<App client={client} />);
  waitUntilExit().then(() => process.exit(0));
}
