import type { Alias, Compositor } from '../types.js';

import fse from '@zokugun/fs-extra-plus/path';

import { asRelativePath } from './utils/as-relative-path.js';
import { MATCHERS } from '../utils/constants.js';

export function replacePaths(outDir: string, tsConfigFile: string, aliases: Alias[], newExtname?: string): Compositor {
	const scrDir = fse.parentPath(tsConfigFile);

	return (file, content) => {
		for(const matcher of MATCHERS) {
			content = content.replaceAll(matcher, (statement, opening: string, specifier: string, closing: string) => {
				const resolvedPath = asRelativePath(file, specifier, aliases, scrDir, outDir, newExtname);

				if(!resolvedPath) {
					return statement;
				}

				return opening + resolvedPath + closing;
			});
		}

		return content;
	};
}

