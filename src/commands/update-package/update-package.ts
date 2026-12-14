
import logger from '@zokugun/cli-utils/logger';
import { stringifyError, xtryAsync } from '@zokugun/xtry';
import process from 'node:process';

import { loadConfig } from '#/config/load-config.js';
import { loadPackage } from '#/package/load-package.js';
import { writePackage } from '#/package/write-package.js';
import { findTSConfigFile } from '#/utils/find-ts-config-file.js';
import { findTSFiles } from '#/utils/find-ts-files.js';
import { configureCJS } from './utils/configure-cjs.js';
import { configureDTS } from './utils/configure-dts.js';
import { configureESM } from './utils/configure-esm.js';

export async function updatePackage(): Promise<void> {
	const root = process.cwd();

	logger.beginTimer();

	let done = logger.createStep('Loading configuration');

	const configResult = await loadConfig(root);
	if(configResult.fails) {
		logger.fatal(configResult.error);
	}

	const config = configResult.value;
	done();

	done = logger.createStep('Loading package.json');

	const packageResult = await loadPackage(root);
	if(packageResult.fails) {
		logger.fatal(packageResult.error);
	}

	const pack = packageResult.value;

	done();

	done = logger.createStep('Preparing new package.json');

	delete pack.data.main;
	delete pack.data.module;
	delete pack.data.types;
	delete pack.data.typesVersions;
	pack.data.exports = {};

	const tsConfigFile = await findTSConfigFile(root, config);
	if(tsConfigFile.fails) {
		logger.fatal(tsConfigFile.error);
	}

	const filesResult = await findTSFiles(root, tsConfigFile.value);
	if(filesResult.fails) {
		logger.fatal(filesResult.error);
	}

	if(filesResult.value.ts.length === 0) {
		await configureDTS(config, pack.data);
	}
	else {
		if(config.formats.esm) {
			await configureESM(config, pack.data);
		}

		if(config.formats.cjs) {
			await configureCJS(config, pack.data);
		}
	}

	done();

	done = logger.createStep('Writing package.json');

	const result = await xtryAsync(writePackage(root, pack));
	if(result.fails) {
		logger.fatal(stringifyError(result.error));
	}

	done();

	logger.finishTimer();
}
