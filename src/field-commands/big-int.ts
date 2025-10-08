import type { BitStream } from 'bit-buffer';
import type BigIntFieldOptions from '@/types/big-int-field-options';

export default class BigIntFieldCommand {
	public readonly type = 'bigint';
	public name: string;
	public signed: boolean;
	public endianness: 'current' | 'big' | 'little';
	public options?: BigIntFieldOptions;
	public bits = 64;

	constructor(settings: { name: string; signed: boolean; endianness?: 'current' | 'big' | 'little'; options?: BigIntFieldOptions; }) {
		this.name = settings.name;
		this.signed = settings.signed;
		this.endianness = settings.endianness || 'current';
		this.options = settings.options;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): bigint {
		const currentEndianness = stream.bigEndian;

		if (this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big' ? true : false;
		}

		let high: number;
		let low: number;

		if (stream.bigEndian) {
			high = this.signed ? stream.readInt32() : stream.readUint32();
			low = stream.readUint32();
		} else {
			low = stream.readUint32();
			high = this.signed ? stream.readInt32() : stream.readUint32();
		}

		stream.bigEndian = currentEndianness;

		return (BigInt(high) << 32n) | BigInt(low);
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const currentEndianness = stream.bigEndian;

		if (this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big' ? true : false;
		}

		const value = BigInt(parsed[this.name] as bigint);
		const high = Number((value >> 32n) & 0xFFFFFFFFn);
		const low = Number(value & 0xFFFFFFFFn);

		if (stream.bigEndian) {
			if (this.signed) {
				stream.writeInt32(high);
			} else {
				stream.writeUint32(high);
			}

			stream.writeUint32(low);
		} else {
			stream.writeUint32(low);

			if (this.signed) {
				stream.writeInt32(high);
			} else {
				stream.writeUint32(high);
			}
		}

		stream.bigEndian = currentEndianness;
	}
}
