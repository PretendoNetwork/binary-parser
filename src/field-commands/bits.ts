import type { BitStream } from 'bit-buffer';
import type NumberFieldOptions from '@/types/number-field-options';

export default class BitsFieldCommand {
	public readonly type = 'bits';
	public name: string;
	public options?: NumberFieldOptions;
	public bits: number;

	constructor(settings: { name: string; options?: NumberFieldOptions; bits: number; }) {
		this.name = settings.name;
		this.options = settings.options;
		this.bits = settings.bits;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): number {
		return stream.readBits(this.bits);
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		stream.writeBits(parsed[this.name] as number, this.bits);
	}
}
