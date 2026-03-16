import { Command } from 'commander';
import chalk from 'chalk';
import { getClient, parsePositiveInt } from '../../client.js';
import { AutomationEngine } from '../automations/engine.js';

function getEngine() {
  const client = getClient();
  return new AutomationEngine(client);
}

function describeTrigger(trigger: any): string {
  switch (trigger.type) {
    case 'keyword_match':
      return `keyword: ${(trigger.keywords ?? []).join(', ')}`;
    case 'new_from_user':
      return `user: ${(trigger.usernames ?? []).join(', ')}`;
    case 'cron':
      return `every ${trigger.intervalMinutes ?? 30}m`;
    default:
      return trigger.type;
  }
}

function describeActions(actions: any[]): string {
  return actions.map((a: any) => a.type).join(', ');
}

export const autoCommand = new Command('auto').description('Automation management');

autoCommand
  .command('list')
  .description('List all automations')
  .action(async function (this: Command) {
    const json = this.optsWithGlobals().json;
    try {
      const engine = getEngine();
      const autos = engine.list();
      engine.close();

      if (json) {
        console.log(JSON.stringify(autos, null, 2));
        return;
      }

      if (autos.length === 0) {
        console.log(chalk.dim('No automations. Use "postcli hn auto presets" to see available presets.'));
        return;
      }

      for (const auto of autos) {
        const status = auto.enabled ? chalk.green('ON') : chalk.red('OFF');
        console.log(`${chalk.dim(`#${auto.id}`)} ${status} ${chalk.bold(auto.name)}`);
        console.log(`  Trigger: ${describeTrigger(auto.trigger)}`);
        console.log(`  Actions: ${describeActions(auto.actions)}`);
        if (auto.lastRun) console.log(chalk.gray(`  Last run: ${auto.lastRun} (${auto.runCount} runs)`));
        console.log('');
      }
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

autoCommand
  .command('presets')
  .description('Show available preset automations')
  .action(async function (this: Command) {
    const json = this.optsWithGlobals().json;

    if (json) {
      console.log(JSON.stringify(AutomationEngine.PRESETS, null, 2));
      return;
    }

    console.log(chalk.bold('Available Presets\n'));
    AutomationEngine.PRESETS.forEach((preset, i) => {
      console.log(`${chalk.dim(`${i + 1}.`)} ${chalk.bold(preset.name)}`);
      console.log(`   Trigger: ${describeTrigger(preset.trigger)}`);
      console.log(`   Actions: ${describeActions(preset.actions)}`);
      if ('requiresInput' in preset) {
        console.log(chalk.yellow(`   Requires: ${preset.requiresInput}`));
      }
      console.log('');
    });
    console.log(chalk.dim('Create with: postcli hn auto create <name> --trigger <json> --actions <json>'));
  });

autoCommand
  .command('create <name>')
  .description('Create a new automation')
  .requiredOption('--trigger <json>', 'Trigger config (JSON)')
  .requiredOption('--actions <json>', 'Actions config (JSON array)')
  .action(async function (this: Command, name, opts) {
    const json = this.optsWithGlobals().json;
    try {
      const trigger = JSON.parse(opts.trigger);
      const actions = JSON.parse(opts.actions);
      const engine = getEngine();
      const auto = engine.create(name, trigger, actions);
      engine.close();

      if (json) {
        console.log(JSON.stringify(auto, null, 2));
        return;
      }
      console.log(chalk.green(`Created automation #${auto.id}: ${auto.name}`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

autoCommand
  .command('toggle <id>')
  .description('Enable/disable an automation')
  .action(async function (this: Command, id) {
    const json = this.optsWithGlobals().json;
    try {
      const engine = getEngine();
      const numId = parsePositiveInt(id, 'automation ID');
      const ok = engine.toggle(numId);
      const auto = engine.get(numId);
      engine.close();

      if (!ok) throw new Error(`Automation #${id} not found`);

      if (json) {
        console.log(JSON.stringify({ ok: true, enabled: auto?.enabled }));
        return;
      }
      console.log(chalk.green(`Automation #${id} is now ${auto?.enabled ? 'enabled' : 'disabled'}`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

autoCommand
  .command('run <id>')
  .description('Run an automation once manually')
  .action(async function (this: Command, id) {
    const json = this.optsWithGlobals().json;
    try {
      const engine = getEngine();
      const numId = parsePositiveInt(id, 'automation ID');
      const result = await engine.runOnce(numId);
      engine.close();

      if (json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }

      console.log(chalk.green(`Executed ${result.executed} action(s)`));
      if (result.errors.length) {
        for (const err of result.errors) {
          console.log(chalk.yellow(`  Warning: ${err}`));
        }
      }
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });

autoCommand
  .command('remove <id>')
  .description('Delete an automation')
  .action(async function (this: Command, id) {
    const json = this.optsWithGlobals().json;
    try {
      const engine = getEngine();
      const numId = parsePositiveInt(id, 'automation ID');
      const ok = engine.remove(numId);
      engine.close();

      if (!ok) throw new Error(`Automation #${id} not found`);

      if (json) {
        console.log(JSON.stringify({ ok: true }));
        return;
      }
      console.log(chalk.green(`Automation #${id} removed`));
    } catch (err: any) {
      if (json) { console.log(JSON.stringify({ error: err.message })); process.exit(1); }
      console.error(chalk.red(`Error: ${err.message}`));
      process.exit(1);
    }
  });
