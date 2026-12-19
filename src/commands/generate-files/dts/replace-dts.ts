export function replaceDTS(sourceExt: string, typeExt: string) {
	return (_file: string, content: string): string => {
		content = content
			.replaceAll(/from ("|')(\.\.?\/.*?)\.d.ts\1/g, `from $1$2${sourceExt}$1`)
			.replaceAll(/\bimport\(("|')(\.\.?\/.*?)\.d.ts\1\)/g, `import($1$2${sourceExt}$1)`)
			.replaceAll(/\/\/\/ <reference path=("|')(.*?)\.d.ts\1 \/>/g, `/// <reference path=$1$2${typeExt}$1 />`)
			.replaceAll(/(require|require\.resolve|import)\(("|')(\.\.?\/.*?)\.d.ts\2/g, `$1($2$3${sourceExt}$2`)
			.replaceAll(/(export|import) ("|')(\.\.?\/.*?)\.d.ts\2/g, `$1 $2$3${sourceExt}$2`);

		return content;
	}
}
