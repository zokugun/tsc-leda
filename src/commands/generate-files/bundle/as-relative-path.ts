import type { BundleMap } from './types.js';
import type { Format } from '../types.js';

import fse from '@zokugun/fs-extra-plus/path';

export function asRelativePath(
	outDir: string,
	dirPath: string,
	file: string,
	specifier: string,
	format: Format,
	bundle: BundleMap,
	toCopy: Record<string, string>,
): string | null {
	if(specifier.startsWith('./') || specifier.startsWith('../')) {
		return null;
	}

	for(const { name, entries, copied } of Object.values(bundle)) {
		if(!specifier.startsWith(name)) {
			continue;
		}

		if(specifier === name) {
			const entry = entries['.'];

			const relativeRoot = fse.relative(dirPath, outDir);
			const entryPath = (entry[format] ?? entry.shared) as string;

			if(!copied[name] && !toCopy[name]) {
				toCopy[name] = fse.join(outDir, 'node_modules', name);
				copied[name] = true;
			}

			return fse.posix.join(relativeRoot, 'node_modules', name, entryPath);
		}
	}

	return null;
}
