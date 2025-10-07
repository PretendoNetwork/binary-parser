import type { BitStream } from 'bit-buffer';

export default class BooleanBitFieldCommand {
	public readonly type = 'boolean_bit';
	public readonly bits = 1;
	public name: string;

	constructor(settings: { name: string; }) {
		this.name = settings.name;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): boolean {
		return !!stream.readBits(1);
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		stream.writeBits(parsed[this.name] ? 1 : 0, 1);
	}
}
