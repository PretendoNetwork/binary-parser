import { getLengthFromValueOrFieldName } from '@/util';
import type { BitStream } from 'bit-buffer';
import type BufferFieldOptions from '@/types/buffer-field-options';

export default class BufferFieldCommand {
	public readonly type = 'buffer';
	public name: string;
	public options: BufferFieldOptions;
	public bits: number;
	public returnBuffer = false;

	constructor(settings: { name: string; options: BufferFieldOptions; bits: number; }) {
		this.name = settings.name;
		this.options = settings.options;
		this.bits = settings.bits;
	}

	parse(stream: BitStream, parsed: Record<string, unknown>): Buffer | Uint8Array {
		let bytes!: Uint8Array;

		if (this.options.readUntil && typeof this.options.readUntil === 'string' && this.options.readUntil === 'eof') {
			const byteLength = stream.length / 8;
			const remaining = byteLength - stream.byteIndex;

			bytes = stream.readArrayBuffer(remaining);
		} else if (this.options.readUntil && typeof this.options.readUntil === 'function') {
			const tempBytes: number[] = [];
			const byteLength = stream.length / 8;

			while (stream.byteIndex < byteLength) {
				const byte = stream.readUint8();

				if (this.options.readUntil(byte)) {
					break;
				}

				tempBytes.push(byte);
			}

			bytes = new Uint8Array(tempBytes);
		} else if (this.options.length) {
			const length = getLengthFromValueOrFieldName(this.options.length, parsed, this.name);
			bytes = stream.readArrayBuffer(length);
		} else {
			throw new Error(`Failed to decode field '${this.name}'. One of 'options.length' or 'options.readUntil' must be set. If using 'options.readUntil', it must be either 'eof' or a function which returns a boolean`);
		}

		return this.returnBuffer ? Buffer.from(bytes) : bytes;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		(parsed[this.name] as Buffer).forEach(byte => stream.writeUint8(byte));
	}
}
