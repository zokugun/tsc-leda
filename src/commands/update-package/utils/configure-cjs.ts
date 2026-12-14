import type { Config } from '#/types.js';

import { isString } from '@zokugun/is-it-type';

import { join } from './join.js';

export async function configureCJS(config: Config, packageJson: Record<string, unknown>): Promise<void> {
	const outDir = config.useFormatDir ? join(config.outDir, 'cjs') : config.outDir;

	if (isString(config.entries['.'])) {
		packageJson.main = join(outDir, config.entries['.'].replace(/\.ts$/, '.cjs'));
	}

	const exports = packageJson.exports as Record<string, { require?: string; }>;
	const typesVersions: Record<string, [string]> = {};

	for (const [key, file] of Object.entries(config.entries)) {
		const entryName = key === '.' ? '.' : join('.', key);

		exports[entryName] ??= {};
		exports[entryName].require = join('.', outDir, file.replace(/\.ts$/, '.cjs'));

		typesVersions[key] = [join('.', outDir, file.replace(/\.ts$/, '.d.cts'))];
	}

	packageJson.typesVersions = { '*': typesVersions };
}
