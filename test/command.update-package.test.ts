import fse from '@zokugun/fs-extra-plus/async';
import { defineTestsWithFiles } from '@zokugun/vitest-toolkit';

import { updatePackage } from '#/commands/update-package/update-package.js';

const PROJECT_ROOT = fse.resolve(import.meta.dirname, '..');

await defineTestsWithFiles(
	async (_manifest, root) => {
		await fse.symlink(fse.join(PROJECT_ROOT, 'node_modules'), fse.join(root, 'node_modules'), 'dir');

		await updatePackage();
	},
	{
		fixture: 'update-packages',
		timeout: 20_000,
	}
)
