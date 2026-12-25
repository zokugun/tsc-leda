import type { AsyncDResult } from '@zokugun/xtry';
import type { Config, Copy } from '#/types.js';
import type { ResolvedCopyEntry } from './types.js';

import { logger } from '@zokugun/cli-utils';
import fse from '@zokugun/fs-extra-plus/async';
import { err, OK, stringifyError } from '@zokugun/xtry';

import { resolveCopies } from './resolve-copies.js';

export async function copyFiles(root: string, copies: Copy[], config: Config): AsyncDResult {
	const resolveds: ResolvedCopyEntry[] = []

	for(const copy of copies) {
		const result = await resolveCopies(copy, root, config, resolveds);

		if(result.fails) {
			return result;
		}
	}

	for(const { from, to, verbose } of resolveds) {
		if(verbose) {
			logger.info(`Copying files from ${fse.relative(root, from)} to ${fse.relative(root, to)}`)
		}

		const result = await fse.copy(from, to);

		if(result.fails) {
			return err(stringifyError(result.error));
		}
	}

	return OK;
}
