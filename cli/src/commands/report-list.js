import { Command } from 'commander';
import chalk from 'chalk';
import { listReports } from '../core/report.js';

export function reportListCommand() {
  return new Command('list')
    .description('List available scan reports')
    .option('--name <string>', 'Filter by repo name')
    .option('--ref <string>', 'Filter by ref')
    .option('--limit <number>', 'Max results', '20')
    .action((opts) => {
      const reports = listReports({ name: opts.name, ref: opts.ref, limit: parseInt(opts.limit) });

      if (reports.length === 0) {
        console.log(chalk.yellow('No reports found.'));
        return;
      }

      const header = `${'ID'.padEnd(10)} ${'REPO'.padEnd(10)} ${'REF'.padEnd(14)} ${'TYPE'.padEnd(8)} ${'DATE'.padEnd(22)} ${'E'.padEnd(4)} ${'W'.padEnd(4)}`;
      console.log(chalk.bold(header));
      console.log('─'.repeat(75));

      for (const r of reports) {
        const date = new Date(r.timestamp).toLocaleString();
        console.log(`${r.id.padEnd(10)} ${r.repo.padEnd(10)} ${r.ref.padEnd(14)} ${r.type.padEnd(8)} ${date.padEnd(22)} ${String(r.summary.error).padEnd(4)} ${String(r.summary.warning).padEnd(4)}`);
      }
    });
}
