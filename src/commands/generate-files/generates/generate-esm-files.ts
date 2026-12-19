import type { AsyncDResult } from '@zokugun/xtry';
import type ts from 'typescript';
import type { Config } from '#/types.js';
import type { BundleMap } from '../bundle/types.js';
import type { Alias } from '../types.js';
import type { ModifiedFile } from '../utils/restore-modified-files.js';

import { exec } from '@zokugun/cli-utils';
import fse from '@zokugun/fs-extra-plus/path';
import { err, OK, stringifyError } from '@zokugun/xtry';

import { MODULE_2_RESOLUTION } from '#utils/module.js';
import { replaceBundle } from '../bundle/replace-bundle.js';
import { copySoloDTS } from '../dts/copy-solo-dts.js';
import { replaceDTS } from '../dts/replace-dts.js';
import { replaceMTS } from '../dts/replace-mts.js';
import { replacePaths } from '../paths/replace-paths.js';
import { renameDTS } from '../renames/rename-dts.js';
import { renameJS } from '../renames/rename-js.js';
import { compose } from '../utils/compose.js';
import { replaceDirectives } from '../utils/replace-directives.js';
import { resolveModule } from '../utils/resolve-module.js';
import { restoreModifiedFiles } from '../utils/restore-modified-files.js';

export async function generateESMFiles(
	root: string,
	config: Config,
	tsConfigFile: string,
	dtsFiles: string[],
	aliases: Alias[],
	bundleEntries: BundleMap | undefined,
	tsConfig: ts.ParsedCommandLine,
): AsyncDResult {
	const { declaration = false } = tsConfig.options;
	const outDir = config.useFormatDir ? fse.join(config.outDir, 'esm') : config.outDir;
	const module = config.tsModule.esm ?? resolveModule(tsConfig) ?? 'node16';
	const moduleResolution = MODULE_2_RESOLUTION[module];
	const modifiedFiles: ModifiedFile[] = [];

	const replaceResult = await replaceDirectives(tsConfig.fileNames, 'esm', modifiedFiles, root);
	if(replaceResult.fails) {
		return replaceResult;
	}

	const execResult = await exec('npx', ['tsc', '-p', tsConfigFile, '--declaration', String(declaration), '--outDir', outDir, '--module', module, '--moduleResolution', moduleResolution], { cwd: root, stdio: 'pipe' });

	const restore = await restoreModifiedFiles(modifiedFiles, root);
	if(restore.fails) {
		return restore;
	}

	if(execResult.fails) {
		return err(stringifyError(execResult.error));
	}

	const jsResult = await renameJS(outDir, '.mjs', compose(replacePaths(outDir, tsConfigFile, aliases, '.mjs'), replaceDTS('.mjs', '.d.mts')));
	if(jsResult.fails) {
		return jsResult;
	}

	if(declaration) {
		const dtsResult = await renameDTS(
			outDir,
			'.d.mts',
			compose(replacePaths(outDir, tsConfigFile, aliases, '.mjs'), replaceMTS, replaceDTS('.d.mts', '.d.mts')),
		);
		if(dtsResult.fails) {
			return dtsResult;
		}

		const copyResult = await copySoloDTS(dtsFiles, '.d.mts', '.mjs', 'export {};\n', root, outDir, config);
		if(copyResult.fails) {
			return copyResult;
		}
	}

	if(bundleEntries) {
		const result = await replaceBundle(root, config.outDir, outDir, 'esm', bundleEntries);

		if(result.fails) {
			return result;
		}
	}

	return OK;
}
