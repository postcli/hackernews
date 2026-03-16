#!/usr/bin/env node
import { Command } from 'commander';
import { authCommand } from './commands/auth.js';
import { storiesCommand } from './commands/stories.js';
import { commentsCommand } from './commands/comments.js';
import { userCommand } from './commands/user.js';
import { submitCommand } from './commands/submit.js';
import { searchCommand } from './commands/search.js';
import { threadsCommand } from './commands/threads.js';
import { newcommentsCommand } from './commands/newcomments.js';
import { autoCommand } from './commands/auto.js';

if (process.argv.includes('--mcp')) {
  import('../mcp/index.js').then(({ startMcpServer }) => startMcpServer()).catch((err) => {
    console.error('MCP server failed:', err);
    process.exit(1);
  });
} else {
  const program = new Command()
    .name('postcli-hn')
    .description('HackerNews CLI and MCP Server')
    .version(process.env.npm_package_version || '0.1.0')
    .option('-j, --json', 'Output as JSON (for scripts and AI agents)')
    .enablePositionalOptions()
    .passThroughOptions();

  program.addCommand(authCommand);
  program.addCommand(storiesCommand);
  program.addCommand(commentsCommand);
  program.addCommand(userCommand);
  program.addCommand(submitCommand);
  program.addCommand(searchCommand);
  program.addCommand(threadsCommand);
  program.addCommand(newcommentsCommand);
  program.addCommand(autoCommand);

  program
    .command('tui')
    .description('Interactive terminal UI')
    .action(async () => {
      const { getClient } = await import('../client.js');
      const { startTui } = await import('./tui/index.js');
      startTui(getClient());
    });

  program.parse();
}
