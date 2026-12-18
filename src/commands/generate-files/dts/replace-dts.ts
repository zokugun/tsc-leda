export function replaceDTS(newExtname: string) {
	return (_file: string, content: string): string => {
		content = content
			.replaceAll(/from ("|')(\.\.?\/.*?)\.d.ts\1/g, `from $1$2${newExtname}$1`)
			.replaceAll(/\bimport\(("|')(\.\.?\/.*?)\.d.ts\1\)/g, `import($1$2${newExtname}$1)`)
			.replaceAll(/\/\/\/ <reference path=("|')(.*?)\.d.ts\1 \/>/g, `/// <reference path=$1$2${newExtname}$1 />`)
			.replaceAll(/(require|require\.resolve|import)\(("|')(\.\.?\/.*?)\.d.ts\2/g, `$1($2$3${newExtname}$2`)
			.replaceAll(/(export|import) ("|')(\.\.?\/.*?)\.d.ts\2/g, `$1 $2$3${newExtname}$2`);

		return content;
	}
}
