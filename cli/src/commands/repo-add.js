import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { addRepo } from '../core/repo-manager.js';

export function repoAddCommand() {
  return new Command('add')
    .description('Register a new repository')
    .option('--name <string>', 'Unique identifier for this repo')
    .option('--url <string>', 'Clone URL — HTTPS or SSH')
    .option('--provider <string>', 'github | gitlab | bitbucket | azuredevops | generic')
    .option('--auth <string>', 'pat | ssh (default: pat)', 'pat')
    .action(async (opts) => {
      try {
        let { name, url, provider, auth } = opts;

        if (!name || !url || !provider) {
          const answers = await inquirer.prompt([
            ...(!name ? [{ type: 'input', name: 'name', message: 'Repository name:' }] : []),
            ...(!url ? [{ type: 'input', name: 'url', message: 'Clone URL:' }] : []),
            ...(!provider ? [{ type: 'list', name: 'provider', message: 'Provider:', choices: ['github', 'gitlab', 'bitbucket', 'azuredevops', 'generic'] }] : []),
          ]);
          name = name || answers.name;
          url = url || answers.url;
          provider = provider || answers.provider;
        }

        const repoData = { name, url, provider, auth };

        if (auth === 'pat') {
          const { pat } = await inquirer.prompt([
            { type: 'password', name: 'pat', message: 'Enter Personal Access Token:', mask: '*' },
          ]);
          const { patConfirm } = await inquirer.prompt([
            { type: 'password', name: 'patConfirm', message: 'Confirm token:', mask: '*' },
          ]);
          if (pat !== patConfirm) {
            console.error(chalk.red('Tokens do not match.'));
            process.exit(1);
          }
          repoData.pat = pat;
        } else if (auth === 'ssh') {
          const { sshKeyPath, sshPassphrase } = await inquirer.prompt([
            { type: 'input', name: 'sshKeyPath', message: 'Path to private key file:', default: '~/.ssh/id_rsa' },
            { type: 'password', name: 'sshPassphrase', message: 'Passphrase (leave empty if none):', mask: '*' },
          ]);
          repoData.sshKeyPath = sshKeyPath;
          repoData.sshPassphrase = sshPassphrase;
        }

        addRepo(repoData);
        console.log(chalk.green(`Repository '${name}' registered successfully.`));
      } catch (err) {
        console.error(chalk.red(err.message));
        process.exit(1);
      }
    });
}
