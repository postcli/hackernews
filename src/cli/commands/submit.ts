import { Command } from 'commander';
import chalk from 'chalk';
import { getClient } from '../../client.js';

export const submitCommand = new Command('submit').description('Submit stories to HN');

submitCommand
  .command('link')
  .description('Submit a link')
  .requiredOption('-t, --title <title>', 'Story title')
  .requiredOption('-u, --url <url>', 'URL to submit')
  .action(async function (this: Command, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      await client.submit({ title: opts.title, url: opts.url });

      if (json) {
        console.log(JSON.stringify({ ok: true }));
        return;
      }
      console.log(chalk.green('Story submitted!'));
      console.log(chalk.dim('Check https://news.ycombinator.com/newest to see it.'));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

submitCommand
  .command('text')
  .description('Submit a text post (Ask HN, Show HN, etc.)')
  .requiredOption('-t, --title <title>', 'Story title')
  .requiredOption('-b, --body <text>', 'Post body text')
  .action(async function (this: Command, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      await client.submit({ title: opts.title, text: opts.body });

      if (json) {
        console.log(JSON.stringify({ ok: true }));
        return;
      }
      console.log(chalk.green('Text post submitted!'));
      console.log(chalk.dim('Check https://news.ycombinator.com/newest to see it.'));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });
