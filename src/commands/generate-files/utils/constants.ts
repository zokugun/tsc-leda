export const MATCHERS = [
	// require('package'), require.resolve('package'), import('package')
	/((?:require|require\.resolve|import)\(")([^"]+)("\))/g,
	/((?:require|require\.resolve|import)\(')([^']+)('\))/g,
	// import 'package'
	/((?:export|import) ")([^"]+)(")/g,
	/((?:export|import) ')([^']+)(')/g,
	// import {} from 'package', import * as name from 'package'
	/((?:export|import) .+ from ")([^"]+)(")/g,
	/((?:export|import) .+ from ')([^']+)(')/g,
	// multiline import/exports with {}
	/((?:export|import) \{\n[^}]+\} from ")([^"]+)(")/g,
	/((?:export|import) \{\n[^}]+\} from ')([^']+)(')/g,
];
