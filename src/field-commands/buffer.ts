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
		const length = getLengthFromValueOrFieldName(this.options.length, parsed, this.name);
		return Buffer.from(stream.readArrayBuffer(length));
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		(parsed[this.name] as Buffer).forEach(byte => stream.writeUint8(byte));
	}
}
