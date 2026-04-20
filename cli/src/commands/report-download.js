import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import { getReportFile, getReport } from '../core/report.js';
import { generateHtmlReport } from '../core/report-html.js';

export function reportDownloadCommand() {
  return new Command('download')
    .description('Download a report')
    .requiredOption('--id <string>', 'Report ID (8-char uuid)')
    .option('--out <path>', 'Destination path')
    .option('--format <string>', 'sarif | json | html', 'sarif')
    .action((opts) => {
      try {
        const format = opts.format;
        const ext = format === 'html' ? '.html' : format === 'json' ? '.json' : '.sarif';
        const outPath = opts.out || `./${opts.id}${ext}`;

        if (format === 'html') {
          const report = getReport(opts.id);
          if (!report) {
            console.error(chalk.red(`Report '${opts.id}' not found.`));
            process.exit(1);
          }
          const html = generateHtmlReport(report.sarif, { repo: report.repo, ref: report.ref, timestamp: report.scan.timestamp });
          fs.writeFileSync(outPath, html);
        } else {
          const reportFile = getReportFile(opts.id);
          if (!reportFile) {
            console.error(chalk.red(`Report '${opts.id}' not found.`));
            process.exit(1);
          }
          fs.copyFileSync(reportFile.filePath, outPath);
        }

        console.log(chalk.green(`Report saved to: ${outPath}`));
      } catch (err) {
        console.error(chalk.red(err.message));
        process.exit(1);
      }
    });
}
