import type { AsyncDResult } from '@zokugun/xtry';
import type { BundleEntry, BundleMap } from './types.js';

import fse from '@zokugun/fs-extra-plus/async';
import { isNonBlankString, isRecord } from '@zokugun/is-it-type';
import { err, ok, stringifyError } from '@zokugun/xtry';

export async function resolveBundleEntries(root: string, config: string[]): AsyncDResult<BundleMap> {
	const map: BundleMap = {};

	for(const name of config) {
		const file = fse.join(root, 'node_modules', name, 'package.json');
		const result = await fse.readJSON(file, 'utf8');

		if(result.fails) {
			return err(`Failed to read package.json: ${stringifyError(result.error)}`);
		}

		if(!isRecord(result.value)) {
			return err(`The file "${file}" must export an object.`);
		}

		const entries: Record<string, BundleEntry> = {};

		if(isRecord<Record<string, Record<string, string>>>(result.value.exports)) {
			for(const [ name, entry ] of Object.entries(result.value.exports)) {
				if(isNonBlankString<string>(entry.main) && isNonBlankString<string>(entry.module)) {
					entries[name] = { cjs: entry.main, esm: entry.module };
				}
				else if(isNonBlankString<string>(entry.types)) {
					entries[name] = { shared: entry.types };
				}
				else {
					return err(`The file "${file}" is missing "main", "module" or "types" in "exports[${name}]".`);
				}
			}
		}
		else {
			if(isNonBlankString<string>(result.value.main) && isNonBlankString<string>(result.value.module)) {
				entries['.'] = { cjs: result.value.main, esm: result.value.module };
			}
			else if(isNonBlankString<string>(result.value.types)) {
				entries['.'] = { shared: result.value.types };
			}
			else {
				return err(`The file "${file}" is missing "main", "module" or "types".`);
			}
		}

		map[name] = {
			name,
			entries,
			copied: {},
		}
	}

	return ok(map);
}
