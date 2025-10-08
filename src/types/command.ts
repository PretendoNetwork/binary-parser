import type BitsFieldCommand from '@/field-commands/bits';
import type BooleanBitFieldCommand from '@/field-commands/boolean-bit';
import type IntFieldCommand from '@/field-commands/int';
import type BigIntFieldCommand from '@/field-commands/big-int';
import type FloatFieldCommand from '@/field-commands/float';
import type DoubleFieldCommand from '@/field-commands/double';
import type BufferFieldCommand from '@/field-commands/buffer';
import type StringFieldCommand from '@/field-commands/string';
import type NestFieldCommand from '@/field-commands/nest';
import type ArrayFieldCommand from '@/field-commands/array';

type FieldCommand =
	BitsFieldCommand |
	BooleanBitFieldCommand |
	IntFieldCommand |
	BigIntFieldCommand |
	FloatFieldCommand |
	DoubleFieldCommand |
	BufferFieldCommand |
	StringFieldCommand |
	NestFieldCommand |
	ArrayFieldCommand;

type Command =
	{ type: 'set_endianness'; endianness: 'big' | 'little'; } |
	{ type: 'check_min'; value: number; } |
	{ type: 'check_max'; value: number; } |
	{ type: 'check_range'; min: number; max: number; } |
	{ type: 'custom_validate'; callback: (parsed: any) => void; } |
	{ type: 'skip'; bits: number; } |
	FieldCommand;

export default Command;
