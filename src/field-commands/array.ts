import * as b from '@/parser';
import BooleanBitFieldCommand from '@/field-commands/boolean-bit';
import IntFieldCommand from '@/field-commands/int';
import BigIntFieldCommand from '@/field-commands/big-int';
import FloatFieldCommand from '@/field-commands/float';
import DoubleFieldCommand from '@/field-commands/double';
import { getLengthFromValueOrFieldName } from '@/util';
import type { BitStream } from 'bit-buffer';
import type ArrayFieldOptions from '@/types/array-field-options';
import type FieldCommand from '@/types/field-command-interface';

// TODO - There HAS to be a better way to do this, this all feels SUPER smelly
// TODO - Support things like nested arrays, strings, buffers, etc.

export type ParserReadMethods =
	'booleanBit' |
	'uint8' |
	'int8' |
	'uint16' |
	'uint16le' |
	'uint16be' |
	'int16' |
	'int16le' |
	'int16be' |
	'uint32' |
	'uint32le' |
	'uint32be' |
	'int32' |
	'int32le' |
	'int32be' |
	'uint64' |
	'uint64le' |
	'uint64be' |
	'int64' |
	'int64le' |
	'int64be' |
	'float' |
	'floatle' |
	'floatbe' |
	'double' |
	'doublele' |
	'doublebe';

export type ParserReadMethodReturnType<T extends ParserReadMethods> =
	T extends 'booleanBit' ? boolean
		: T extends 'uint64' | 'uint64le' | 'uint64be' | 'int64' | 'int64le' | 'int64be' ? bigint
			: number;

export default class ArrayFieldCommand<P extends ParserReadMethods | b.Parser<any> = any> {
	public readonly type = 'array';
	public name: string;
	public options: ArrayFieldOptions & { type: P; };

	private command?: FieldCommand;

	get bits(): number {
		let totalBits = 0;

		if (typeof this.options.length === 'number') {
			if (this.options.type instanceof b.Parser) {
				totalBits = this.options.length * this.options.type.size() * 8;
			} else if (this.command && 'bits' in this.command) {
				totalBits = this.options.length * this.command.bits;
			}
		}

		return totalBits;
	}

	constructor(settings: { name: string; options: ArrayFieldOptions & { type: P; }; }) {
		this.name = settings.name;
		this.options = settings.options;

		switch (this.options.type) {
			case 'booleanBit':
				this.command = new BooleanBitFieldCommand({ name: 'value' });
				break;
			case 'uint8':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'current', bits: 8 });
				break;
			case 'int8':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'current', bits: 8 });
				break;
			case 'uint16':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'current', bits: 16 });
				break;
			case 'uint16le':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'little', bits: 16 });
				break;
			case 'uint16be':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'big', bits: 16 });
				break;
			case 'int16':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'current', bits: 16 });
				break;
			case 'int16le':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'little', bits: 16 });
				break;
			case 'int16be':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'big', bits: 16 });
				break;
			case 'uint32':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'current', bits: 32 });
				break;
			case 'uint32le':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'little', bits: 32 });
				break;
			case 'uint32be':
				this.command = new IntFieldCommand({ name: 'value', signed: false, endianness: 'big', bits: 32 });
				break;
			case 'int32':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'current', bits: 32 });
				break;
			case 'int32le':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'little', bits: 32 });
				break;
			case 'int32be':
				this.command = new IntFieldCommand({ name: 'value', signed: true, endianness: 'big', bits: 32 });
				break;
			case 'uint64':
				this.command = new BigIntFieldCommand({ name: 'value', signed: false, endianness: 'current' });
				break;
			case 'uint64le':
				this.command = new BigIntFieldCommand({ name: 'value', signed: false, endianness: 'little' });
				break;
			case 'uint64be':
				this.command = new BigIntFieldCommand({ name: 'value', signed: false, endianness: 'big' });
				break;
			case 'int64':
				this.command = new BigIntFieldCommand({ name: 'value', signed: true, endianness: 'current' });
				break;
			case 'int64le':
				this.command = new BigIntFieldCommand({ name: 'value', signed: true, endianness: 'little' });
				break;
			case 'int64be':
				this.command = new BigIntFieldCommand({ name: 'value', signed: true, endianness: 'big' });
				break;
			case 'float':
				this.command = new FloatFieldCommand({ name: 'value', endianness: 'current' });
				break;
			case 'floatle':
				this.command = new FloatFieldCommand({ name: 'value', endianness: 'little' });
				break;
			case 'floatbe':
				this.command = new FloatFieldCommand({ name: 'value', endianness: 'big' });
				break;
			case 'double':
				this.command = new DoubleFieldCommand({ name: 'value', endianness: 'current' });
				break;
			case 'doublele':
				this.command = new DoubleFieldCommand({ name: 'value', endianness: 'little' });
				break;
			case 'doublebe':
				this.command = new DoubleFieldCommand({ name: 'value', endianness: 'big' });
				break;
		}
	}

	parse(stream: BitStream, parsed: Record<string, unknown>): unknown[] {
		const length = getLengthFromValueOrFieldName(this.options.length, parsed, this.name);
		const array: unknown[] = [];

		for (let i = 0; i < length; i++) {
			if (this.options.type instanceof b.Parser) {
				array.push(this.options.type.parse(stream));
			} else {
				const value = this.command!.parse(stream, parsed);

				array.push(value);
			}
		}

		return array;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		const array = parsed[this.name] as unknown[];

		for (let i = 0; i < array.length; i++) {
			if (this.options.type instanceof b.Parser) {
				const bytes = this.options.type.encode(array[i] as Record<string, unknown>);
				bytes.forEach(byte => stream.writeUint8(byte));
			} else {
				this.command!.encode(stream, { value: array[i] });
			}
		}
	}
}
