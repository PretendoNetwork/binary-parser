import { getLengthFromValueOrFieldName } from '@/util';
import type { BitStream } from 'bit-buffer';
import type BufferFieldOptions from '@/types/buffer-field-options';

export default class BufferFieldCommand {
	public readonly type = 'buffer';
	public name: string;
	public options: BufferFieldOptions;
	public bits: number;

	constructor(settings: { name: string; options: BufferFieldOptions; bits: number; }) {
		this.name = settings.name;
		this.options = settings.options;
		this.bits = settings.bits;
	}

	parse(stream: BitStream, parsed: Record<string, unknown>): Buffer {
		let buffer: Buffer;

		if (this.options.readUntil && typeof this.options.readUntil === 'string' && this.options.readUntil === 'eof') {
			const byteLength = stream.length / 8;
			const remaining = byteLength - stream.byteIndex;

			buffer = Buffer.from(stream.readArrayBuffer(remaining));
		} else if (this.options.readUntil && typeof this.options.readUntil === 'function') {
			const bytes: number[] = [];
			const byteLength = stream.length / 8;

			while (stream.byteIndex < byteLength) {
				const byte = stream.readUint8();

				if (this.options.readUntil(byte)) {
					break;
				}

				bytes.push(byte);
			}

			buffer = Buffer.from(bytes);
		} else if (this.options.length) {
			const length = getLengthFromValueOrFieldName(this.options.length, parsed, this.name);
			buffer = Buffer.from(stream.readArrayBuffer(length));
		} else {
			throw new Error(`Failed to decode field '${this.name}'. One of 'options.length' or 'options.readUntil' must be set. If using 'options.readUntil', it must be either 'eof' or a function which returns a boolean`);
		}

		return buffer;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		(parsed[this.name] as Buffer).forEach(byte => stream.writeUint8(byte));
	}
}
