import type { BitStream } from 'bit-buffer';
import type NumberFieldOptions from '@/types/number-field-options';

export default class DoubleFieldCommand {
	public readonly type = 'double';
	public name: string;
	public endianness: 'current' | 'big' | 'little';
	public options?: NumberFieldOptions;
	public bits = 32;

	constructor(settings: { name: string; endianness: 'current' | 'big' | 'little'; options?: NumberFieldOptions; }) {
		this.name = settings.name;
		this.endianness = settings.endianness;
		this.options = settings.options;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): number {
		const currentEndianness = stream.bigEndian;

		if (this.bits !== 8 && this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big' ? true : false;
		}

		const value = stream.readFloat64();

		stream.bigEndian = currentEndianness;

		return value;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const currentEndianness = stream.bigEndian;

		if (this.bits !== 8 && this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big' ? true : false;
		}

		const value = parsed[this.name] as number;

		stream.writeFloat64(value);

		stream.bigEndian = currentEndianness;
	}
}
