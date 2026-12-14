import { Command } from '@zokugun/cli-utils/commander';

import { generateFiles } from './commands/generate-files/generate-files.js';
import { updatePackage } from './commands/update-package/update-package.js';
import pkg from '../package.json' with { type: 'json' };

const program = new Command();

program
	.version(pkg.version, '-v, --version')
	.description(pkg.description);

program
	.command('update-package')
	.description('update the package.json')
	.action(updatePackage);

program
	.command('generate')
	.description('generate the files')
	.action(generateFiles);

program.parse();
