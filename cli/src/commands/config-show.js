import { Command } from 'commander';
import { getConfigMasked } from '../core/config.js';

export function configShowCommand() {
  return new Command('show')
    .description('Show current config (secrets masked)')
    .action(() => {
      const config = getConfigMasked();
      console.log(JSON.stringify(config, null, 2));
    });
}
