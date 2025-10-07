import type { BitStream } from 'bit-buffer';
import type StringFieldOptions from '@/types/string-field-options';

export default class StringFieldCommand {
	public readonly type = 'string';
	public name: string;
	public options: StringFieldOptions;
	public bits: number;

	constructor(settings: { name: string; options: StringFieldOptions; bits: number; }) {
		this.name = settings.name;
		this.options = settings.options;
		this.bits = settings.bits;
	}

	parse(stream: BitStream): string {
		return Buffer.from(stream.readArrayBuffer(this.options.length)).toString(this.options.encoding);
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const stringBuffer = Buffer.from(parsed[this.name] as string, this.options.encoding);
		const terminatedBuffer = Buffer.alloc(this.options.length);

		terminatedBuffer.set(stringBuffer);
		terminatedBuffer.forEach(byte => stream.writeUint8(byte));
	}
}
