import { Command } from 'commander';
import { execFile } from 'child_process';
import chalk from 'chalk';

export function serveCommand() {
  return new Command('serve')
    .description('Start or restart nginx + API server')
    .option('--port <number>', 'API port', '3031')
    .action((opts) => {
      console.log(chalk.blue('Starting Bey-SAST services...'));

      // Start API server
      const api = execFile('node', ['/app/cli/src/api/server.js'], {
        env: { ...process.env, API_PORT: opts.port },
      });
      api.stdout?.pipe(process.stdout);
      api.stderr?.pipe(process.stderr);

      // Start nginx
      execFile('nginx', ['-g', 'daemon off;'], (err) => {
        if (err) console.error(chalk.red(`nginx error: ${err.message}`));
      });

      console.log(chalk.green(`API running on port ${opts.port}`));
      console.log(chalk.green(`Dashboard at http://localhost:3030`));
    });
}
