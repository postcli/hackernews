import { Command } from 'commander';
import chalk from 'chalk';
import { getClient, parsePositiveInt } from '../../client.js';
import { formatComment, separator } from '../formatters.js';

export const threadsCommand = new Command('threads')
  .description('View your comment threads (requires auth)')
  .option('-l, --limit <n>', 'Number of comments', '20')
  .action(async function (this: Command, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const limit = parsePositiveInt(opts.limit, 'limit');

      const auth = await client.testAuth();
      if (!auth.ok || !auth.username) {
        throw new Error('Not authenticated. Run: postcli-hn auth login');
      }

      const comments = await client.listThreads(auth.username, { limit });

      if (json) {
        console.log(JSON.stringify(comments.map((c) => c.toData()), null, 2));
        return;
      }

      if (comments.length === 0) {
        console.log(chalk.dim('No threads found.'));
        return;
      }

      console.log(chalk.bold(`Threads by ${auth.username}\n`));
      for (const comment of comments) {
        console.log(formatComment(comment));
        console.log(separator());
      }
      console.log(chalk.dim(`${comments.length} comment(s)`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });
