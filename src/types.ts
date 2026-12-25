import type { EOLStyle, Indent } from '@zokugun/text-line-utils';
import type { ModuleType } from './utils/module.js';

export type Config = {
	bundle?: string[];
	copies?: Copy[];
	entries: Record<string, string>;
	formats: {
		cjs: boolean;
		esm: boolean;
	};
	outDir: string;
	srcDir: string;
	tsModule: {
		cjs: ModuleType;
		esm?: ModuleType;
	};
	useFormatDir: boolean;
};

export type Copy = {
	flatten: boolean;
	from: string[];
	to?: string;
	verbose: boolean;
};

export type Package = {
	data: Record<string, unknown>;
	eol: EOLStyle;
	finalEOL: boolean;
	indent: Indent;
};
