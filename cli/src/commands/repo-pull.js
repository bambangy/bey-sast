import { Command } from 'commander';
import chalk from 'chalk';
import { cloneOrPull } from '../core/git.js';

export function repoPullCommand() {
  return new Command('pull')
    .description('Clone or update a repository ref')
    .requiredOption('--name <string>', 'Repository name')
    .requiredOption('--ref <string>', 'Branch, tag, or "source:target" for PR mode')
    .option('--type <string>', 'branch | tag | pr', 'branch')
    .action(async (opts) => {
      try {
        console.log(chalk.blue(`Pulling ${opts.name} (${opts.type}: ${opts.ref})...`));
        const repoPath = await cloneOrPull(opts.name, opts.ref, opts.type);
        console.log(chalk.green(`Done. Repository at: ${repoPath}`));
      } catch (err) {
        console.error(chalk.red(err.message));
        process.exit(1);
      }
    });
}
