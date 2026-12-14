import type { Config } from '#/types.js';

import { isString } from '@zokugun/is-it-type';

import { join } from './join.js';

export async function configureDTS(config: Config, packageJson: Record<string, unknown>): Promise<void> {
 	const { outDir } = config;

	if (isString(config.entries['.'])) {
		packageJson.types = join('.', outDir, config.entries['.'].replace(/\.ts$/, '.d.ts'));
	}

	const exports = packageJson.exports as Record<string, { types?: string; }>;

	for (const [key, file] of Object.entries(config.entries)) {
		const entryName = key === '.' ? '.' : join('.', key);

		exports[entryName] ??= {};
		exports[entryName].types = join('.', outDir, file.replace(/\.ts$/, '.d.ts'));
	}
}
