#!/usr/bin/env node

import { Command } from 'commander';
import { repoAddCommand } from '../src/commands/repo-add.js';
import { repoListCommand } from '../src/commands/repo-list.js';
import { repoRemoveCommand } from '../src/commands/repo-remove.js';
import { repoPullCommand } from '../src/commands/repo-pull.js';
import { scanCommand } from '../src/commands/scan.js';
import { reportListCommand } from '../src/commands/report-list.js';
import { reportDownloadCommand } from '../src/commands/report-download.js';
import { configSetCommand } from '../src/commands/config-set.js';
import { configShowCommand } from '../src/commands/config-show.js';
import { serveCommand } from '../src/commands/serve.js';

const program = new Command();

program
  .name('bey-sast')
  .description('Bey-SAST — Static Application Security Testing Platform')
  .version('1.0.0');

const repo = program.command('repo').description('Manage repositories');
repo.addCommand(repoAddCommand());
repo.addCommand(repoListCommand());
repo.addCommand(repoRemoveCommand());
repo.addCommand(repoPullCommand());

program.addCommand(scanCommand());

const report = program.command('report').description('Manage scan reports');
report.addCommand(reportListCommand());
report.addCommand(reportDownloadCommand());

const config = program.command('config').description('Platform configuration');
config.addCommand(configSetCommand());
config.addCommand(configShowCommand());

program.addCommand(serveCommand());

program.parse();
