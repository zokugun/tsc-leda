import type { AsyncDResult } from '@zokugun/xtry';

import { exec } from '@zokugun/cli-utils';
import fse from '@zokugun/fs-extra-plus/path';
import { toLines } from '@zokugun/text-line-utils';
import { err, ok, stringifyError } from '@zokugun/xtry';

export async function findTSFiles(root: string, tsConfigFile: string): AsyncDResult<{ dts: string[]; ts: string[] }> {
	const result = await exec('npx', ['tsc', '-p', tsConfigFile, '--listFilesOnly'], { cwd: root });

	if(result.fails) {
		return err(stringifyError(result.error));
	}

	const modulesPrefix = `node_modules${fse.separator}`;
	const dts: string[] = [];
	const ts: string[] = [];

	for(const path of toLines(result.value.stdout)) {
		const normalizedPath = fse.normalize(path);

		if(!normalizedPath.startsWith(root)) {
			continue;
		}

		const file = normalizedPath.slice(Math.max(0, root.length + 1));

		if(file.startsWith(modulesPrefix)) {
			continue;
		}

		if(file.endsWith('.d.ts')) {
			dts.push(file);
		}
		else if(file.endsWith('.ts')) {
			ts.push(file);
		}
	}

	return ok({ dts, ts });
}
