import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { setConfigKey } from '../core/config.js';

export function configSetCommand() {
  return new Command('set')
    .description('Set a global config key')
    .requiredOption('--key <string>', 'Config key')
    .action(async (opts) => {
      try {
        const secretKeys = ['CLAUDE_API_KEY', 'API_KEY'];
        const isSecret = secretKeys.includes(opts.key);

        const { value } = await inquirer.prompt([
          {
            type: isSecret ? 'password' : 'input',
            name: 'value',
            message: `Enter value for ${opts.key}:`,
            mask: isSecret ? '*' : undefined,
          },
        ]);

        setConfigKey(opts.key, value);
        console.log(chalk.green(`Config key '${opts.key}' updated.`));
      } catch (err) {
        console.error(chalk.red(err.message));
        process.exit(1);
      }
    });
}
