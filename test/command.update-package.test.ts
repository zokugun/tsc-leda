import { defineTestsWithFiles } from '@zokugun/vitest-toolkit';

import { updatePackage } from '#/commands/update-package.js';

await defineTestsWithFiles(
	async () => {
		await updatePackage();
	},
	{
		fixture: 'update-packages',
		timeout: 20_000,
	}
)
