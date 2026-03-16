import { Command } from 'commander';
import chalk from 'chalk';
import { getClient, parsePositiveInt } from '../../client.js';
import { formatStory, separator } from '../formatters.js';

export const searchCommand = new Command('search').description('Search HN stories');

searchCommand
  .command('query <text>')
  .description('Search stories by keyword (via Algolia)')
  .option('-l, --limit <n>', 'Number of results', '20')
  .option('-d, --by-date', 'Sort by date instead of relevance')
  .option('--ask', 'Search only Ask HN')
  .option('--show', 'Search only Show HN')
  .action(async function (this: Command, text, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const limit = parsePositiveInt(opts.limit, 'limit');

      let tags: string | undefined;
      if (opts.ask) tags = 'ask_hn';
      else if (opts.show) tags = 'show_hn';

      const stories = await client.search(text, {
        limit,
        sortByDate: opts.byDate,
        tags,
      });

      if (json) {
        console.log(JSON.stringify(stories.map((s) => s.toData()), null, 2));
        return;
      }

      if (stories.length === 0) {
        console.log(chalk.dim('No results.'));
        return;
      }

      console.log(chalk.bold(`Search: "${text}"\n`));
      for (let i = 0; i < stories.length; i++) {
        console.log(formatStory(stories[i], i));
      }
      console.log(separator());
      console.log(chalk.dim(`${stories.length} results`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });
