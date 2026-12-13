import fse from '@zokugun/fs-extra-plus/async';
import { defineTestsWithFiles } from '@zokugun/vitest-toolkit';

import { generateFiles } from '#/commands/generate-files/generate-files.js';

const PROJECT_ROOT = fse.resolve(import.meta.dirname, '..');

await defineTestsWithFiles(
	async (_manifest, root) => {
		await fse.symlink(fse.join(PROJECT_ROOT, 'node_modules'), fse.join(root, 'node_modules'), 'dir');

		await generateFiles();
	},
	{
		fixture: 'generate-files',
		timeout: 20_000,
		validate: (name) => !name.startsWith('windows') || process.platform === 'win32',
	},
);
