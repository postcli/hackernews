import { Command } from 'commander';
import chalk from 'chalk';
import { getClient, parsePositiveInt } from '../../client.js';
import { formatComment, separator } from '../formatters.js';

export const newcommentsCommand = new Command('newcomments')
  .description('List recent global comments')
  .option('-l, --limit <n>', 'Number of comments', '20')
  .action(async function (this: Command, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const limit = parsePositiveInt(opts.limit, 'limit');

      const comments = await client.listRecentComments({ limit });

      if (json) {
        console.log(JSON.stringify(comments.map((c) => c.toData()), null, 2));
        return;
      }

      if (comments.length === 0) {
        console.log(chalk.dim('No recent comments found.'));
        return;
      }

      console.log(chalk.bold('Recent Comments\n'));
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
