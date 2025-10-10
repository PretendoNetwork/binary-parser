import type { BitStream } from 'bit-buffer';
import type NumberFieldOptions from '@/types/number-field-options';

export default class DoubleFieldCommand {
	public readonly type = 'double';
	public name: string;
	public endianness: 'current' | 'big' | 'little';
	public options?: NumberFieldOptions;
	public bits = 64;

	constructor(settings: { name: string; endianness: 'current' | 'big' | 'little'; options?: NumberFieldOptions; }) {
		this.name = settings.name;
		this.endianness = settings.endianness;
		this.options = settings.options;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): number {
		const currentEndianness = stream.bigEndian;

		if (this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big';
		}

		// * bit-buffer has a bug in its `readFloat64` method when in little-endian mode.
		// * When in little-endian, it does not flip the entire 8 bytes. So we have to
		// * do this manually
		const bytes = new Uint8Array(8);
		for (let i = 0; i < 8; i++) {
			bytes[i] = stream.readUint8();
		}

		const view = new DataView(bytes.buffer);
		const value = view.getFloat64(0, this.endianness === 'little');

		stream.bigEndian = currentEndianness;

		return value;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const currentEndianness = stream.bigEndian;

		if (this.endianness !== 'current') {
			stream.bigEndian = this.endianness === 'big';
		}

		// * bit-buffer has a bug in its `readFloat64` method when in little-endian mode.
		// * When in little-endian, it does not flip the entire 8 bytes. So we have to
		// * do this manually
		const value = parsed[this.name] as number;
		const view = new DataView(new ArrayBuffer(8));

		view.setFloat64(0, value, this.endianness === 'little');

		for (let i = 0; i < 8; i++) {
			stream.writeUint8(view.getUint8(i));
		}

		stream.bigEndian = currentEndianness;
	}
}
