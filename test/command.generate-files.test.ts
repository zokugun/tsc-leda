import fse from '@zokugun/fs-extra-plus/async';
import { defineTestsWithFiles } from '@zokugun/vitest-toolkit';

import { generateFiles } from '#/commands/generate-files/generate-files.js';

const PROJECT_ROOT = fse.resolve(import.meta.dirname, '..');

await defineTestsWithFiles(
	async (_manifest, root) => {
		await fse.mkdirs(fse.join(root, 'node_modules'));
		await fse.symlink(fse.join(PROJECT_ROOT, 'node_modules', '.bin'), fse.join(root, 'node_modules', '.bin'), 'dir');
		await fse.symlink(fse.join(PROJECT_ROOT, 'node_modules', '@types'), fse.join(root, 'node_modules', '@types'), 'dir');
		await fse.symlink(fse.join(PROJECT_ROOT, 'node_modules', '@zokugun'), fse.join(root, 'node_modules', '@zokugun'), 'dir');
		await fse.symlink(fse.join(PROJECT_ROOT, 'node_modules', 'typescript'), fse.join(root, 'node_modules', 'typescript'), 'dir');

		await generateFiles();
	},
	{
		fixture: 'generate-files',
		timeout: 20_000,
		validate: (name) => !name.startsWith('windows') || process.platform === 'win32',
	},
);
