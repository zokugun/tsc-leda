import type { AsyncDResult, DResult, YResult } from '@zokugun/xtry';
import type { Config, Copy } from '#/types.js';
import type { ModuleType } from '#utils/module.js';

import fse from '@zokugun/fs-extra-plus/async';
import { isArray, isBoolean, isNonBlankString, isRecord, isString } from '@zokugun/is-it-type';
import { err, ok, stringifyError, toYResultAsync, xtrySync, yech } from '@zokugun/xtry';
import YAML from 'yaml';

import { MODULES } from '#utils/module.js';

const CONFIG_FILES: Array<{ name: string; type?: 'json' | 'yaml' }> = [
	{
		name: '.tscledarc.yml',
		type: 'yaml',
	},
	{
		name: '.tscledarc.yaml',
		type: 'yaml',
	},
	{
		name: '.tscledarc.json',
		type: 'json',
	},
	{
		name: '.tscledarc',
	},
];

export async function loadConfig(fileRoot: string): AsyncDResult<Config> { // {{{
	for(const { name, type } of CONFIG_FILES) {
		const filename = fse.join(fileRoot, name);
		const result = await tryReadConfigFile(filename, fileRoot, name, type);

		if(result.fails || result.success) {
			return result;
		}
	}

	return normalizeConfig({}, fileRoot, '');
} // }}}

async function normalizeConfig(data: unknown, root: string, source: string): AsyncDResult<Config> { // {{{
	if(!isRecord(data)) {
		return err(`Config file ${source} must export an object.`);
	}

	const outDir = isNonBlankString<string>(data.outDir) ? data.outDir : 'dist';
	const sourceDir = isNonBlankString<string>(data.srcDir) ? data.srcDir : 'src';

	let bundle: string[] | undefined;

	if(isArray<string>(data.bundle, isNonBlankString)) {
		bundle = data.bundle;
	}

	let copies: Copy[] | undefined;

	if(isArray(data.copy)) {
		copies = [];

		for(const copy of data.copy) {
			if(isRecord(copy)) {
				let from: string[];

				if(isArray<string>(copy.from, isNonBlankString)) {
					from = copy.from;
				}
				else if(isNonBlankString<string>(copy.from)) {
					from = [copy.from];
				}
				else {
					continue;
				}

				const flatten = isBoolean(copy.flatten) ? copy.flatten : false;
				const to = isNonBlankString<string>(copy.to) ? copy.to : undefined;
				const verbose = isBoolean(copy.verbose) ? copy.verbose : false;

				copies.push({
					flatten,
					from,
					to,
					verbose,
				});
			}
			else if(isNonBlankString<string>(copy)) {
				copies.push({
					from: [copy],
					flatten: false,
					verbose: false,
				});
			}
		}
	}

	const entries: Record<string, string> = {};

	if(isRecord(data.entry)) {
		for(const [key, value] of Object.entries(data.entry)) {
			if(isNonBlankString<string>(key) && isNonBlankString<string>(value)) {
				entries[key] = value;
			}
		}
	}
	else if(isNonBlankString<string>(data.entry)) {
		entries['.'] = data.entry;
	}

	const formats = { cjs: false, esm: false };

	if(isArray(data.format)) {
		for(const format of data.format) {
			if(format === 'cjs') {
				formats.cjs = true;
			}
			else if(format === 'esm') {
				formats.esm = true;
			}
		}
	}
	else if(isString(data.format)) {
		if(data.format === 'cjs') {
			formats.cjs = true;
		}
		else if(data.format === 'esm') {
			formats.esm = true;
		}
	}
	else {
		const file = fse.join(root, 'package.json');

		const result = await fse.readJSON(file);
		if(result.fails) {
			return err(`Failed to read package.json: ${stringifyError(result.error)}`);
		}

		if(isRecord(result.value) && result.value.type === 'module') {
			formats.esm = true;
		}
		else {
			formats.cjs = true;
		}
	}

	const tsModule: Config['tsModule'] = { cjs: 'commonjs' };

	if(isRecord(data.tsModule)) {
		const { cjs, esm } = data.tsModule;

		if(isNonBlankString<string>(cjs)) {
			const value = cjs.trim().toLowerCase();

			if(MODULES.includes(value as ModuleType)) {
				tsModule.cjs = cjs as ModuleType;
			}
		}

		if(isNonBlankString<string>(esm)) {
			const value = esm.trim().toLowerCase();

			if(esm !== 'commonjs' && MODULES.includes(value as ModuleType)) {
				tsModule.esm = esm as ModuleType;
			}
		}
	}

	let useFormatDir = false;

	if(formats.cjs && formats.esm) {
		useFormatDir = true;
	}
	else if(isBoolean(data.useFormatDir)) {
		({ useFormatDir } = data);
	}

	return ok({
		bundle,
		copies,
		entries,
		formats,
		outDir,
		srcDir: sourceDir,
		tsModule,
		useFormatDir,
	});
} // }}}

function parseConfigContent(content: string, type?: 'json' | 'yaml'): DResult<unknown> { // {{{
	if(type === 'json') {
		return xtrySync(() => JSON.parse(content) as unknown, stringifyError);
	}

	if(type === 'yaml') {
		return xtrySync(() => YAML.parse(content) as unknown, stringifyError);
	}

	let result = xtrySync(() => JSON.parse(content) as unknown, stringifyError);

	if(result.fails) {
		result = xtrySync(() => YAML.parse(content) as unknown, stringifyError);
	}

	return result;
} // }}}

async function tryReadConfigFile(filename: string, root: string, name: string, type?: 'json' | 'yaml'): Promise<YResult<Config, string, 'not-found'>> { // {{{
	const content = await fse.readFile(filename, 'utf8');

	if(content.fails) {
		if(content.error.code === 'ENOENT') {
			return yech('not-found');
		}

		return err(`Failed to read ${name} from package: ${stringifyError(content.error)}`);
	}

	const parsed = parseConfigContent(content.value, type);

	if(parsed.fails) {
		return err(`Failed to parse ${name} from package: ${parsed.error}`);
	}

	return toYResultAsync(normalizeConfig(parsed.value, root, name));
} // }}}
