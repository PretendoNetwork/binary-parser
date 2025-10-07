import type { BitStream } from 'bit-buffer';
import type NumberFieldOptions from '@/types/number-field-options';

export default class IntFieldCommand {
	public readonly type = 'int';
	public name: string;
	public signed: boolean;
	public endianness: 'current' | 'big' | 'little';
	public options?: NumberFieldOptions;
	public bits: 8 | 16 | 32;

	constructor(settings: { name: string; signed: boolean; endianness?: 'current' | 'big' | 'little'; options?: NumberFieldOptions; bits: 8 | 16 | 32; }) {
		this.name = settings.name;
		this.signed = settings.signed;
		this.endianness = settings.endianness || 'current'; // * Only not set for 8 bit numbers, so this doesn't matter
		this.options = settings.options;
		this.bits = settings.bits;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): number {
		const currentEndianness = stream.bigEndian;
		let value: number;

		if (this.bits !== 8 && this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big' ? true : false;
		}

		if (this.signed) {
			value = this.bits === 8 ? stream.readInt8() : this.bits === 16 ? stream.readInt16() : stream.readInt32();
		} else {
			value = this.bits === 8 ? stream.readUint8() : this.bits === 16 ? stream.readUint16() : stream.readUint32();
		}

		stream.bigEndian = currentEndianness;

		return value;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const currentEndianness = stream.bigEndian;

		if (this.bits !== 8 && this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big' ? true : false;
		}

		const value = parsed[this.name] as number;

		if (this.signed) {
			if (this.bits === 8) {
				stream.writeInt8(value);
			} else if (this.bits === 16) {
				stream.writeInt16(value);
			} else {
				stream.writeInt32(value);
			}
		} else {
			if (this.bits === 8) {
				stream.writeUint8(value);
			} else if (this.bits === 16) {
				stream.writeUint16(value);
			} else {
				stream.writeUint32(value);
			}
		}

		stream.bigEndian = currentEndianness;
	}
}
