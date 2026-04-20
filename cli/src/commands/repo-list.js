import { Command } from 'commander';
import chalk from 'chalk';
import { listRepos } from '../core/repo-manager.js';

export function repoListCommand() {
  return new Command('list')
    .description('List all registered repositories')
    .action(() => {
      const repos = listRepos();
      if (repos.length === 0) {
        console.log(chalk.yellow('No repositories registered.'));
        return;
      }

      const header = `${'NAME'.padEnd(16)} ${'PROVIDER'.padEnd(14)} ${'AUTH'.padEnd(6)} ${'LAST PULL'.padEnd(22)} ${'LAST SCAN'.padEnd(22)}`;
      console.log(chalk.bold(header));
      console.log('─'.repeat(80));

      for (const repo of repos) {
        const lastPull = repo.lastPull ? new Date(repo.lastPull).toLocaleString() : '—';
        const lastScan = repo.lastScan ? new Date(repo.lastScan).toLocaleString() : '—';
        console.log(`${repo.name.padEnd(16)} ${repo.provider.padEnd(14)} ${repo.auth.padEnd(6)} ${lastPull.padEnd(22)} ${lastScan.padEnd(22)}`);
      }
    });
}
