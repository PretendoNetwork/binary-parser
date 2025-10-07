import type { BitStream } from 'bit-buffer';

export default interface FieldCommand {
	readonly type: string;
	name: string;
	bits: number;

	parse: (stream: BitStream, parsed: Record<string, unknown>) => unknown;
	encode: (stream: BitStream, parsed: Record<string, unknown>) => void;
}
