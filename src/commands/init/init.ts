import { unwrapFatal } from '@zokugun/cli-utils';

import logger from '@zokugun/cli-utils/logger';
import fse from '@zokugun/fs-extra-plus/async';
import { isRecord } from '@zokugun/is-it-type';
import process from 'node:process';
import YAML from 'yaml';

type Options = {
	json?: boolean;
	yaml?: boolean;
	yml?: boolean;
};

export async function init(options: Options): Promise<void> {
	const root = process.cwd();

	logger.beginTimer();

	const configFile = `.tscledarc.${options.yaml ? 'yaml' : options.yml ? 'yml' : 'json'}`;
	const configPath = fse.join(root, configFile);

	if(await fse.isNonEmptyFile(configPath)) {
		logger.fatal(`${configFile} already exists`)
	}

	const defaults = {
		srcDir: 'src',
		outDir: 'dist',
		entry: {
			'.': 'src/index.ts',
		},
		formats: {
			cjs: false,
			esm: false,
		},
		useFormatDir: false,
	};

	const result = await fse.readJSON(fse.join(root, 'package.json'));

	if(!result.fails) {
		if(isRecord(result.value) && result.value.type === 'module') {
			defaults.formats.esm = true;
		}
		else {
			defaults.formats.cjs = true;
		}
	}

	if(options.yaml || options.yml) {
		unwrapFatal(await fse.outputFile(configPath, YAML.stringify(defaults)));
	}
	else {
		unwrapFatal(await fse.outputJSON(configPath, defaults));
	}

	logger.finishTimer();
}
