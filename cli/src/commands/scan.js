import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import { cloneOrPull } from '../core/git.js';
import { Scanner } from '../core/scanner.js';
import { updateRepoField } from '../core/repo-manager.js';

export function scanCommand() {
  return new Command('scan')
    .description('Run SAST scan')
    .requiredOption('--name <string>', 'Repository name')
    .requiredOption('--mode <string>', 'branch | tag | pr')
    .option('--ref <string>', 'Branch or tag name')
    .option('--source <string>', 'Source branch (PR mode)')
    .option('--target <string>', 'Target branch (PR mode)')
    .option('--pull', 'Auto-pull before scan')
    .option('--engines <list>', 'Comma-separated engine list')
    .option('--threshold <path>', 'Path to threshold config JSON')
    .option('--output <path>', 'Override output root directory')
    .action(async (opts) => {
      try {
        // Validate mode-specific options
        if (opts.mode === 'pr' && (!opts.source || !opts.target)) {
          console.error(chalk.red('PR mode requires --source and --target'));
          process.exit(1);
        }
        if ((opts.mode === 'branch' || opts.mode === 'tag') && !opts.ref) {
          console.error(chalk.red(`${opts.mode} mode requires --ref`));
          process.exit(1);
        }

        // Auto-pull
        if (opts.pull) {
          const ref = opts.mode === 'pr' ? `${opts.source}:${opts.target}` : opts.ref;
          console.log(chalk.blue(`Pulling ${opts.name}...`));
          await cloneOrPull(opts.name, ref, opts.mode);
        }

        // Parse engines
        const engines = opts.engines ? opts.engines.split(',').map(e => e.trim()) : undefined;

        // Parse threshold
        let threshold;
        if (opts.threshold) {
          threshold = JSON.parse(fs.readFileSync(opts.threshold, 'utf-8'));
        }

        const scanner = new Scanner();

        // Subscribe to events for CLI output
        const refLabel = opts.mode === 'pr'
          ? `${opts.source} → ${opts.target}`
          : opts.ref;

        scanner.on('start', (data) => {
          console.log(chalk.bold(`\nScanning ${data.repo} — ${data.mode === 'pr' ? 'PR: ' : ''}${refLabel}`));
        });

        scanner.on('engine', (data) => {
          const icons = { waiting: '⏳', running: '⏳', done: '✔ ', failed: '✘ ' };
          const colors = { waiting: 'gray', running: 'blue', done: 'green', failed: 'red' };
          const icon = icons[data.status] || '?';
          const color = colors[data.status] || 'white';
          process.stdout.write(`\r  ${icon} ${data.engine.padEnd(10)} [${data.status}]   \n`);
        });

        scanner.on('result', (data) => {
          const { error, warning, note } = data.counts;
          const total = error + warning + note;
          console.log(`  ✔  ${data.engine.padEnd(10)} ${total} findings  (${error} errors, ${warning} warnings, ${note} notes)`);
        });

        scanner.on('progress', (data) => {
          console.log(chalk.gray(`  [${data.engine}] ${data.message}`));
        });

        scanner.on('error', (data) => {
          console.error(chalk.red(`  Error: ${data.message}`));
        });

        scanner.on('complete', (data) => {
          console.log('  ' + '─'.repeat(50));
          console.log(`  Total        ${data.summary.total} findings  (${data.summary.error} errors, ${data.summary.warning} warnings, ${data.summary.note} notes)`);
          console.log();
          if (data.outputFile) {
            console.log(`  Output:     ${data.outputFile}`);
          }
          console.log(`  Report ID:  ${data.scanId}`);
          console.log(`  Dashboard:  http://localhost:3030`);

          if (data.thresholdBreached) {
            console.log();
            console.log(chalk.red(`  Threshold:  ✘ Breached  →  EXIT CODE 1`));
          }
        });

        const result = await scanner.scan({
          name: opts.name,
          mode: opts.mode,
          ref: opts.ref,
          source: opts.source,
          target: opts.target,
          engines,
          threshold,
          outputDir: opts.output,
        });

        updateRepoField(opts.name, 'lastScan', new Date().toISOString());
        process.exit(result.exitCode);
      } catch (err) {
        console.error(chalk.red(err.message));
        process.exit(2);
      }
    });
}
