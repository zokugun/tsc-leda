import type { BundleMap } from './bundle/types.js';

import { logger, unwrapFatal } from '@zokugun/cli-utils';
import fse from '@zokugun/fs-extra-plus/path';
import { stringifyError } from '@zokugun/xtry';
import process from 'node:process';
import ts from 'typescript';

import { loadConfig } from '#/config/load-config.js';
import { findTSConfigFile } from '#/utils/find-ts-config-file.js';
import { findTSFiles } from '#/utils/find-ts-files.js';
import { resolveBundleEntries } from './bundle/resolve-bundle-entries.js';
import { copyFiles } from './copy/copy-files.js';
import { copySoloDTS } from './dts/copy-solo-dts.js';
import { generateCJSFiles } from './generates/generate-cjs-files.js';
import { generateESMFiles } from './generates/generate-esm-files.js';
import { buildAliases } from './paths/build-aliases.js';
import { prepareOutput } from './utils/prepare-output.js';

export async function generateFiles(): Promise<void> {
	const root = process.cwd();

	logger.beginTimer();

	const done = logger.createStep('Loading configuration');

	const configResult = await loadConfig(root);
	if(configResult.fails) {
		logger.fatal(configResult.error);
	}

	const config = configResult.value;
	done();

	const result = await prepareOutput(root, config);
	if(result.fails) {
		logger.fatal(stringifyError(result.error));
	}

	const tsConfigFile = await findTSConfigFile(root, config);
	if(tsConfigFile.fails) {
		logger.fatal(tsConfigFile.error);
	}

	// eslint-disable-next-line ts/unbound-method
	const rawTSConfig = ts.readConfigFile(tsConfigFile.value, ts.sys.readFile);
	if(rawTSConfig.error) {
		logger.fatal(stringifyError(rawTSConfig.error.messageText));
	}

	const parsedTSConfig = ts.parseJsonConfigFileContent(rawTSConfig.config, ts.sys, fse.parentPath(tsConfigFile.value));

	const aliases = await buildAliases(root, parsedTSConfig);
	if(aliases.fails) {
		logger.fatal(aliases.error);
	}

	const filesResult = await findTSFiles(root, tsConfigFile.value);
	if(filesResult.fails) {
		logger.fatal(filesResult.error);
	}

	let bundleEntries: BundleMap | undefined;

	if(config.bundle) {
		const result = await resolveBundleEntries(root, config.bundle);
		if(result.fails) {
			logger.fatal(result.error);
		}

		bundleEntries = result.value;
	}

	if(filesResult.value.ts.length === 0) {
		const done = logger.createStep('Copying declarations');

		const copyResult = await copySoloDTS(filesResult.value.dts, '.d.ts', null, null, root, config.outDir, config);
		if(copyResult.fails) {
			logger.fatal(copyResult.error);
		}

		done();
	}
	else {
		if(config.formats.cjs) {
			const done = logger.createStep('Generating CommonJS');

			const result = await generateCJSFiles(root, config, tsConfigFile.value, filesResult.value.dts, aliases.value, bundleEntries, parsedTSConfig);
			if(result.fails) {
				logger.fatal(result.error);
			}

			done();
		}

		if(config.formats.esm) {
			const done = logger.createStep('Generating ESM');

			const result = await generateESMFiles(root, config, tsConfigFile.value, filesResult.value.dts, aliases.value, bundleEntries, parsedTSConfig);
			if(result.fails) {
				logger.fatal(result.error);
			}

			done();
		}
	}

	if(config.copies) {
		const done = logger.createStep('Copying files');

		unwrapFatal(await copyFiles(root, config.copies, config));

		done();
	}

	logger.finishTimer();
}
