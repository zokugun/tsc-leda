import type { AsyncDResult } from '@zokugun/xtry';
import type { BundleMap } from './types.js';
import type { Format } from '../types.js';

import { asLookup } from '@zokugun/collection-utils';
import fse from '@zokugun/fs-extra-plus/async';
import { err, OK, stringifyError } from '@zokugun/xtry';

import { asRelativePath } from './as-relative-path.js';
import { MATCHERS } from '../utils/constants.js';

const FILE_EXTS = asLookup(['.cjs', '.js', '.mjs', '.ts'])

export async function replaceBundle(root: string, outDir: string, dirPath: string, format: Format, bundle: BundleMap): AsyncDResult {
	const tsExtname = format === 'cjs' ? '.cjs' : '.mjs';
	const dtsExtname = format === 'cjs' ? '.d.cts' : '.d.mts';

	const files = await fse.walk(dirPath, {
		asPaths: true,
		collect: true,
		filter: ({ path }) => path.endsWith(tsExtname) || path.endsWith(dtsExtname),
		traverseAll: true,
	});

	if(files.fails) {
		return err(stringifyError(files.error));
	}

	const toCopy: Record<string, string> = {}

	for(const file of files.value) {
		const filePath = fse.join(dirPath, file);
		const content = await fse.readFile(filePath, 'utf8');
		if(content.fails) {
			return err(stringifyError(content.error));
		}

		let patchedContent = content.value;

		for(const matcher of MATCHERS) {
			patchedContent = patchedContent.replaceAll(matcher, (statement, opening: string, specifier: string, closing: string) => {
				const resolvedPath = asRelativePath(outDir, dirPath, file, specifier, format, bundle, toCopy);

				if(!resolvedPath) {
					return statement;
				}

				return opening + resolvedPath + closing;
			});
		}

		const writeResult = await fse.writeFile(filePath, patchedContent, 'utf8');
		if(writeResult.fails) {
			return err(stringifyError(writeResult.error));
		}
	}

	for(const [name, destination] of Object.entries(toCopy)) {
		const sourcePath = fse.join(root, 'node_modules', name);
		const destinationPath = fse.join(root, destination);

		const copyResult = await fse.copy(sourcePath, destinationPath, {
			filter: ({ path, stats }) => stats.isDirectory() || FILE_EXTS[fse.baseExt(path)],
			overwrite: true,
		});

		if(copyResult.fails) {
			return err(stringifyError(copyResult.error));
		}
	}

	return OK;
}
