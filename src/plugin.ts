import { Command } from 'commander';
import { authCommand } from './cli/commands/auth.js';
import { storiesCommand } from './cli/commands/stories.js';
import { commentsCommand } from './cli/commands/comments.js';
import { userCommand } from './cli/commands/user.js';
import { submitCommand } from './cli/commands/submit.js';
import { searchCommand } from './cli/commands/search.js';
import { threadsCommand } from './cli/commands/threads.js';
import { newcommentsCommand } from './cli/commands/newcomments.js';
import { autoCommand } from './cli/commands/auto.js';
import { startMcpServer } from './mcp/index.js';

export function registerCommands(program: Command): void {
  const hn = new Command('hn')
    .description('HackerNews - stories, comments, submit, upvote')
    .option('-j, --json', 'Output as JSON (for scripts and AI agents)')
    .enablePositionalOptions()
    .passThroughOptions();

  hn.addCommand(authCommand);
  hn.addCommand(storiesCommand);
  hn.addCommand(commentsCommand);
  hn.addCommand(userCommand);
  hn.addCommand(submitCommand);
  hn.addCommand(searchCommand);
  hn.addCommand(threadsCommand);
  hn.addCommand(newcommentsCommand);
  hn.addCommand(autoCommand);

  hn
    .command('tui')
    .description('Interactive terminal UI')
    .action(async () => {
      const { getClient } = await import('./client.js');
      const { startTui } = await import('./cli/tui/index.js');
      startTui(getClient());
    });

  program.addCommand(hn);
}

export { startMcpServer };
