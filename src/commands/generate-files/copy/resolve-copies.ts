import type { AsyncDResult } from '@zokugun/xtry';
import type { Copy, Config } from '#/types.js';
import type { ResolvedCopyEntry } from './types.js';

import fse from '@zokugun/fs-extra-plus/async';
import { err, OK, stringifyError } from '@zokugun/xtry';

import { isDynamicPattern } from './is-dynamic-pattern.js';

export async function resolveCopies(entry: Copy, root: string, config: Config, resolveds: ResolvedCopyEntry[]): AsyncDResult {
	let { from: paths } = entry;

	if(entry.from.some((path) => isDynamicPattern(path))) {
		const result = await fse.walk(root, {
			asPaths: true,
			collect: true,
			glob: fse.gb.pico(entry.from),
		});

		if(result.fails) {
			return err(stringifyError(result.error));
		}

		paths = result.value;
	}

	const { flatten, verbose } = entry;

	for(const path of paths) {
		const from = fse.resolve(root, path);
		const to = entry.to ? fse.resolve(root, entry.to) : config.outDir;
		const rel = fse.relative(root, from);
		const base = fse.baseName(rel);
		const dir = fse.parentPath(rel);
		const destDir = (flatten || (!flatten && !dir)) ? to : dir.replace(dir.split(fse.separator)[0], to)
		const dest = fse.join(destDir, base);

		resolveds.push({
			from,
			to: dest,
			verbose,
		})
	}

	return OK;
}
