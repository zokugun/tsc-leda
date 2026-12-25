import picomatch from 'picomatch';

export function isDynamicPattern(pattern: string): boolean {
	const scan = picomatch.scan(pattern);

	return scan.isGlob || scan.negated;
}
