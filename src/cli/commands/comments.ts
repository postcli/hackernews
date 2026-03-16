import { Command } from 'commander';
import chalk from 'chalk';
import { getClient, parsePositiveInt } from '../../client.js';
import { formatComment, separator } from '../formatters.js';

export const commentsCommand = new Command('comments').description('Browse and reply to comments');

commentsCommand
  .command('list <story-id>')
  .description('List comments on a story')
  .option('-l, --limit <n>', 'Number of top-level comments', '20')
  .option('-r, --recursive', 'Include replies (threaded)')
  .action(async function (this: Command, storyId, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const id = parsePositiveInt(storyId, 'story ID');
      const limit = parsePositiveInt(opts.limit, 'limit');

      const comments = await client.listComments(id, {
        limit,
        recursive: opts.recursive,
      });

      if (json) {
        console.log(JSON.stringify(comments.map((c) => c.toData()), null, 2));
        return;
      }

      if (comments.length === 0) {
        console.log(chalk.dim('No comments.'));
        return;
      }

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

commentsCommand
  .command('get <id>')
  .description('Get a single comment by ID')
  .action(async function (this: Command, commentId) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const id = parsePositiveInt(commentId, 'comment ID');
      const comment = await client.getComment(id);

      if (json) {
        console.log(JSON.stringify(comment.toData(), null, 2));
        return;
      }

      console.log(formatComment(comment));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

commentsCommand
  .command('reply <parent-id> <text>')
  .description('Reply to a story or comment')
  .action(async function (this: Command, parentId, text) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const id = parsePositiveInt(parentId, 'parent ID');
      await client.comment(id, text);

      if (json) {
        console.log(JSON.stringify({ ok: true }));
        return;
      }
      console.log(chalk.green('Comment posted!'));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

commentsCommand
  .command('upvote <id>')
  .description('Upvote a comment')
  .action(async function (this: Command, commentId) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const id = parsePositiveInt(commentId, 'comment ID');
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
