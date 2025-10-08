import type { BitStream } from 'bit-buffer';
import type * as b from '@/parser';
import type NestFieldOptions from '@/types/nest-field-options';

export default class NestFieldCommand<P extends b.Parser<any> = any> {
	public readonly type = 'nest';
	public name: string;
	public options: NestFieldOptions & { type: P; };

	constructor(settings: { name: string; options: NestFieldOptions & { type: P; }; }) {
		this.name = settings.name;
		this.options = settings.options;
	}

	parse(stream: BitStream, _parsed: Record<string, unknown>): b.output<P> {
		return this.options.type.parse(stream) as b.output<P>;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const bytes = this.options.type.encode(parsed[this.name] as Record<string, unknown>);
		bytes.forEach(byte => stream.writeUint8(byte));
	}
}
