import type { Compositor } from '../types.js';

import fse from '@zokugun/fs-extra-plus/async';
import { type AsyncDResult, err, OK, stringifyError } from '@zokugun/xtry';

export async function renameDTS(dirPath: string, newExtname: string, replace: Compositor): AsyncDResult {
	const files = await fse.walk(dirPath, {
		asPaths: true,
		collect: true,
		glob: fse.gb.pico('**/*.d.ts'),
		traverseAll: true,
	});

	if(files.fails) {
		return err(stringifyError(files.error));
	}

	for(const file of files.value) {
		const inputFile = fse.join(dirPath, file);
		const outputFile = inputFile.replace(/\.d\.ts$/, newExtname);

		const content = await fse.readFile(inputFile, 'utf8');
		if(content.fails) {
			return err(stringifyError(content.error));
		}

		const patchedContent = replace(file, content.value);

		const writeResult = await fse.writeFile(outputFile, patchedContent, 'utf8');
		if(writeResult.fails) {
			return err(stringifyError(writeResult.error));
		}

		if(outputFile !== inputFile) {
			const result = await fse.unlink(inputFile);
			if(result.fails) {
				return err(stringifyError(result.error));
			}
		}
	}

	return OK;
}
