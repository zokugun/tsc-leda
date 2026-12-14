import type { Config } from '#/types.js';

import { isString } from '@zokugun/is-it-type';

import { join } from './join.js';

export async function configureESM(config: Config, packageJson: Record<string, unknown>): Promise<void> {
	const outDir = config.useFormatDir ? join(config.outDir, 'esm') : config.outDir;

	if (isString(config.entries['.'])) {
		packageJson.module = join(outDir, config.entries['.'].replace(/\.ts$/, '.mjs'));
	}

	const exports = packageJson.exports as Record<string, { import?: string; }>;

	for (const [key, file] of Object.entries(config.entries)) {
		const entryName = key === '.' ? '.' : join('.', key);

		exports[entryName] ??= {};
		exports[entryName].import = join('.', outDir, file.replace(/\.ts$/, '.mjs'));
	}
}
