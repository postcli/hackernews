import { Command } from 'commander';
import chalk from 'chalk';
import { getClient, parsePositiveInt } from '../../client.js';
import { formatStory, formatDate, separator, stripHtml } from '../formatters.js';
import type { StoryType } from '../../lib/types.js';

const VALID_TYPES = ['top', 'new', 'best', 'ask', 'show', 'job'];

export const storiesCommand = new Command('stories').description('Browse HN stories');

storiesCommand
  .command('list')
  .description('List stories (top, new, best, ask, show, job)')
  .option('-t, --type <type>', `Story type: ${VALID_TYPES.join(', ')}`, 'top')
  .option('-l, --limit <n>', 'Number of stories', '30')
  .option('-o, --offset <n>', 'Offset for pagination', '0')
  .action(async function (this: Command, opts) {
    const json = this.optsWithGlobals().json;
    try {
      if (!VALID_TYPES.includes(opts.type)) {
        throw new Error(`Invalid type "${opts.type}". Use: ${VALID_TYPES.join(', ')}`);
      }
      const client = getClient();
      const limit = parsePositiveInt(opts.limit, 'limit');
      const offset = parseInt(opts.offset, 10) || 0;

      const stories = await client.listStories({
        type: opts.type as StoryType,
        limit,
        offset,
      });

      if (json) {
        console.log(JSON.stringify(stories.map((s) => s.toData()), null, 2));
        return;
      }

      if (stories.length === 0) {
        console.log(chalk.dim('No stories found.'));
        return;
      }

      console.log(chalk.bold(`${opts.type.charAt(0).toUpperCase() + opts.type.slice(1)} Stories\n`));
      for (let i = 0; i < stories.length; i++) {
        console.log(formatStory(stories[i], offset + i));
      }
      console.log(separator());
      console.log(chalk.dim(`${stories.length} stories`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

storiesCommand
  .command('get <id>')
  .description('Get a story by ID with full details')
  .action(async function (this: Command, storyId) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const id = parsePositiveInt(storyId, 'story ID');
      const story = await client.getStory(id);

      if (json) {
        console.log(JSON.stringify(story.toData(), null, 2));
        return;
      }

      console.log(chalk.bold(story.title));
      if (story.url) {
        console.log(chalk.blue(story.url));
      }
      console.log(
        `${chalk.yellow(`${story.score} pts`)} by ${chalk.cyan(story.by)} ${chalk.gray(formatDate(story.publishedAt))}`
      );
      console.log(chalk.gray(`${story.commentCount} comments | ${story.hnUrl}`));
      if (story.text) {
        console.log(separator());
        console.log(stripHtml(story.text));
      }
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

storiesCommand
  .command('past')
  .description("List yesterday's top stories (ranked by score)")
  .option('-l, --limit <n>', 'Number of stories', '30')
  .action(async function (this: Command, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const limit = parsePositiveInt(opts.limit, 'limit');

      const stories = await client.listPastStories({ limit });

      if (json) {
        console.log(JSON.stringify(stories.map((s) => s.toData()), null, 2));
        return;
      }

      if (stories.length === 0) {
        console.log(chalk.dim('No past stories found.'));
        return;
      }

      console.log(chalk.bold("Yesterday's Top Stories\n"));
      for (let i = 0; i < stories.length; i++) {
        console.log(formatStory(stories[i], i));
      }
      console.log(separator());
      console.log(chalk.dim(`${stories.length} stories`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

storiesCommand
  .command('upvote <id>')
  .description('Upvote a story')
  .action(async function (this: Command, storyId) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const id = parsePositiveInt(storyId, 'story ID');
      await client.upvote(id);

      if (json) {
        console.log(JSON.stringify({ ok: true }));
        return;
      }
      console.log(chalk.green('Upvoted!'));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });
