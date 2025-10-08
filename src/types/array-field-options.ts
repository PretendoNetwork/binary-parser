import type { ParserReadMethods } from '@/field-commands/array';
import type { Parser } from '@/parser';

type ArrayFieldOptions<T extends ParserReadMethods | Parser<any> = ParserReadMethods | Parser<any>> = {
	type: T;
	length: number | string;
};

export default ArrayFieldOptions;
