export type BundleEntry = {
	cjs: string;
	esm: string;
	shared?: undefined;
} | {
	cjs?: undefined;
	esm?: undefined;
	shared: string;
};

export type BundleMap = Record<string, BundlePackage>;

export type BundlePackage = {
	copied: Record<string, boolean>;
	entries: Record<string, BundleEntry>;
	name: string;
}
