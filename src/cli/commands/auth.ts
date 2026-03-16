import { Command } from 'commander';
import chalk from 'chalk';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { getClient, getConfigDir, getEnvPath } from '../../client.js';
import { HackerNewsClient } from '../../lib/hackernews.js';
import readline from 'readline';

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => rl.question(question, (answer) => { rl.close(); res(answer.trim()); }));
}

function askPassword(question: string): Promise<string> {
  // Non-TTY: fall back to readline (password visible but works in pipes)
  if (!process.stdin.isTTY) {
    return ask(question);
  }

  return new Promise((res) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);

    let input = '';
    const onData = (buf: Buffer) => {
      const ch = buf.toString();
      if (ch === '\r' || ch === '\n') {
        stdin.removeListener('data', onData);
        stdin.setRawMode(wasRaw ?? false);
        process.stdout.write('\n');
        res(input.trim());
      } else if (ch === '\x7f' || ch === '\b') {
        input = input.slice(0, -1);
      } else if (ch === '\x03') {
        process.exit(130);
      } else {
        input += ch;
      }
    };
    stdin.resume();
    stdin.on('data', onData);
  });
}

function saveCookie(cookie: string) {
  const configDir = getConfigDir();
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true, mode: 0o700 });
  }
  const envPath = getEnvPath();
  let envContent = '';
  if (existsSync(envPath)) {
    envContent = readFileSync(envPath, 'utf-8');
    envContent = envContent.replace(/^HN_COOKIE=.*$/m, '').trim();
    if (envContent) envContent += '\n';
  }
  envContent += `HN_COOKIE=${cookie}\n`;
  writeFileSync(envPath, envContent, { mode: 0o600 });
}

export const authCommand = new Command('auth').description('Authentication management');

authCommand
  .command('login')
  .description('Login with your HackerNews username and password')
  .option('-u, --user <username>', 'HN username (skip prompt)')
  .option('-p, --password <password>', 'HN password (skip prompt)')
  .action(async (opts) => {
    const username = opts.user || await ask('HN Username: ');
    const password = opts.password || await askPassword('HN Password: ');

    console.log(chalk.dim('Logging in...'));
    try {
      const cookie = await HackerNewsClient.login(username, password);
      saveCookie(cookie);

      console.log(chalk.green(`Logged in as ${chalk.bold(username)}`));
      console.log(chalk.green('Credentials saved.'));
    } catch (err: any) {
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

authCommand
  .command('setup')
  .description('Configure credentials manually (paste user cookie)')
  .action(async () => {
    console.log(chalk.bold('Manual Auth Setup\n'));
    console.log('Open news.ycombinator.com in your browser, DevTools > Application > Cookies');
    console.log('and copy the "user" cookie value.\n');

    const cookie = await ask('user cookie: ');
    if (!cookie) {
      console.error(chalk.red('Cookie cannot be empty.'));
      process.exit(1);
    }

    console.log(chalk.dim('Testing connection...'));
    const client = new HackerNewsClient({ cookie });
    const auth = await client.testAuth();
    if (!auth.ok) {
      console.error(chalk.red('Cookie is invalid or expired.'));
      process.exit(1);
    }

    saveCookie(cookie);
    console.log(chalk.green(`Connected as ${chalk.bold(auth.username!)}`));
    console.log(chalk.green('Credentials saved.'));
  });

authCommand
  .command('test')
  .description('Test current connection')
  .action(async () => {
    try {
      const client = getClient();
      const auth = await client.testAuth();
      if (auth.ok) {
        console.log(chalk.green(`Authenticated as ${chalk.bold(auth.username!)}`));
      } else {
        console.log(chalk.yellow('Not authenticated (read-only mode). Run: postcli-hn auth login'));
      }
    } catch (err: any) {
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

authCommand
  .command('logout')
  .description('Remove stored HN credentials')
  .action(async () => {
    const envPath = getEnvPath();
    if (!existsSync(envPath)) {
      console.log(chalk.dim('No credentials found.'));
      return;
    }

    const content = readFileSync(envPath, 'utf-8');
    if (!content.includes('HN_COOKIE')) {
      console.log(chalk.dim('No HN credentials found.'));
      return;
    }

    const cleaned = content
      .split('\n')
      .filter((line) => !line.startsWith('HN_COOKIE='))
      .join('\n')
      .trim();

    writeFileSync(envPath, cleaned ? cleaned + '\n' : '', { mode: 0o600 });
    console.log(chalk.green('HackerNews credentials removed.'));
  });
