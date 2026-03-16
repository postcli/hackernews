import { Command } from 'commander';
import chalk from 'chalk';
import { getClient } from '../../client.js';
import { formatUser } from '../formatters.js';

export const userCommand = new Command('user').description('User profiles');

userCommand
  .command('get <username>')
  .description('Get a user profile')
  .action(async function (this: Command, username) {
    const json = this.optsWithGlobals().json;
    try {
      const client = getClient();
      const user = await client.getUser(username);

      if (json) {
        console.log(JSON.stringify(user.toData(), null, 2));
        return;
      }

      console.log(formatUser(user));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });
