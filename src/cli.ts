import { Command } from '@zokugun/cli-utils/commander';

import { generateFiles } from './commands/generate-files/generate-files.js';
import { init } from './commands/init/init.js';
import { updatePackage } from './commands/update-package/update-package.js';
import pkg from '../package.json' with { type: 'json' };

const program = new Command();

program
	.version(pkg.version, '-v, --version')
	.description(pkg.description);

program
	.command('generate')
	.description('generate the files')
	.action(generateFiles);

program
	.command('init')
	.description('Initialize a new setup')
	.option('--json', 'write the config file in JSON format (default)')
	.option('--yaml', 'write the config file in YAML format with a .yaml extension')
	.option('--yml', 'write the config file in YAML format with a .yml extension')
	.action(init);

program
	.command('update-package')
	.description('update the package.json')
	.action(updatePackage);

program.parse();
