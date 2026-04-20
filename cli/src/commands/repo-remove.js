import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { removeRepo } from '../core/repo-manager.js';

export function repoRemoveCommand() {
  return new Command('remove')
    .description('Unregister a repository')
    .option('--name <string>', 'Repository name')
    .option('--purge', 'Also delete workspace and output files')
    .action(async (opts) => {
      try {
        const { confirm } = await inquirer.prompt([
          { type: 'confirm', name: 'confirm', message: `Remove repository '${opts.name}'?`, default: false },
        ]);
        if (!confirm) return;

        if (opts.purge) {
          const { confirmPurge } = await inquirer.prompt([
            { type: 'confirm', name: 'confirmPurge', message: 'Also delete all workspace and output files?', default: false },
          ]);
          if (!confirmPurge) opts.purge = false;
        }

        removeRepo(opts.name, opts.purge);
        console.log(chalk.green(`Repository '${opts.name}' removed.`));
      } catch (err) {
        console.error(chalk.red(err.message));
        process.exit(1);
      }
    });
}
