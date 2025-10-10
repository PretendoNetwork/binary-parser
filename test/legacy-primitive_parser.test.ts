// * Port of https://github.com/keichi/binary-parser/blob/ff4ab7141441d22bf587c343dff0e72d949be515/test/primitive_parser.ts
// * for vitest. Used to ensure API compatibility, thus marked as "legacy"

import { describe, it, expect } from 'vitest';
import { Parser } from '../dist/parser';

function primitiveParserTests(name: string, factory: (array: Uint8Array | number[]) => Uint8Array): void {
	describe(`Primitive parser (${name})`, () => {
		function hexToBuf(hex: string): Uint8Array {
			return factory(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
		}

		describe('Primitive parsers', () => {
			it('should nothing', () => {
				const parser = Parser.start();
				const buffer = factory([0xa, 0x14, 0x1e, 0x28, 0x32]);

				expect(parser.parse(buffer)).toEqual({});
			});

			it('should parse integer types', () => {
				const parser = Parser.start().uint8('a').int16le('b').uint32be('c');

				const buffer = factory([0x00, 0xd2, 0x04, 0x00, 0xbc, 0x61, 0x4e]);
				expect(parser.parse(buffer)).toEqual({
					a: 0,
					b: 1234,
					c: 12345678
				});
			});

			describe('BigInt64 parsers', () => {
				it('should parse uint64', () => {
					const parser = Parser.start().uint64be('a').uint64le('b');
					const buf = factory([
						0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00,
						0x00, 0xff, 0xff, 0xff, 0xff
					]);
					expect(parser.parse(buf)).toEqual({
						a: BigInt('4294967295'),
						b: BigInt('18446744069414584320')
					});
				});

				it('should parse int64', () => {
					const parser = Parser.start()
						.int64be('a')
						.int64le('b')
						.int64be('c')
						.int64le('d');
					const buf = factory([
						0x00, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0xff, 0x01, 0x00, 0x00,
						0x00, 0xff, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x00, 0xff, 0xff,
						0xff, 0xff, 0x01, 0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0xff
					]);
					expect(parser.parse(buf)).toEqual({
						a: BigInt('4294967295'),
						b: BigInt('-4294967295'),
						c: BigInt('4294967295'),
						d: BigInt('-4294967295')
					});
				});
			});

			it('should use formatter to transform parsed integer', () => {
				const parser = Parser.start()
					.uint8('a', {
						formatter: (val: number) => val * 2
					})
					.int16le('b', {
						formatter: (val: number) => 'test' + String(val)
					});

				const buffer = factory([0x01, 0xd2, 0x04]);
				expect(parser.parse(buffer)).toEqual({ a: 2, b: 'test1234' });
			});

			it('should parse floating point types', () => {
				const parser = Parser.start().floatbe('a').doublele('b');

				const FLT_EPSILON = 0.00001;
				const buffer = factory([
					0x41, 0x45, 0x85, 0x1f, 0x7a, 0x36, 0xab, 0x3e, 0x57, 0x5b, 0xb1,
					0xbf
				]);
				const result = parser.parse(buffer);

				expect(Math.abs(result.a - 12.345)).toBeLessThan(FLT_EPSILON);
				expect(Math.abs(result.b - -0.0678)).toBeLessThan(FLT_EPSILON);
			});

			it('should handle endianness', () => {
				const parser = Parser.start().int32le('little').int32be('big');

				const buffer = factory([
					0x4e, 0x61, 0xbc, 0x00, 0x00, 0xbc, 0x61, 0x4e
				]);
				expect(parser.parse(buffer)).toEqual({
					little: 12345678,
					big: 12345678
				});
			});

			it('should seek offset', () => {
				const parser = Parser.start()
					.uint8('a')
					.seek(3)
					.uint16le('b')
					.uint32be('c');

				const buffer = factory([
					0x00, 0xff, 0xff, 0xfe, 0xd2, 0x04, 0x00, 0xbc, 0x61, 0x4e
				]);
				expect(parser.parse(buffer)).toEqual({
					a: 0,
					b: 1234,
					c: 12345678
				});
			});
		});

		describe('Bit field parsers', () => {
			function binaryLiteral(s: string): Uint8Array {
				const bytes = Array<number>();

				s = s.replace(/\s/g, '');
				expect(s.length % 8).toBe(0);
				for (let i = 0; i < s.length; i += 8) {
					bytes.push(parseInt(s.slice(i, i + 8), 2));
				}

				return factory(bytes);
			}

			it('binary literal helper should work', () => {
				expect(binaryLiteral('11110000')).toEqual(factory([0xf0]));
				expect(binaryLiteral('11110000 10100101')).toEqual(factory([0xf0, 0xa5]));
			});

			it('should parse 1-byte-length bit field sequence', () => {
				const parser1 = new Parser().bit1('a').bit2('b').bit4('c').bit1('d');

				const buf = binaryLiteral('1 10 1010 0');
				expect(parser1.parse(buf)).toEqual({
					a: 1,
					b: 2,
					c: 10,
					d: 0
				});

				const parser2 = new Parser()
					.endianness('little')
					.bit1('a')
					.bit2('b')
					.bit4('c')
					.bit1('d');

				expect(parser2.parse(buf)).toEqual({
					a: 0,
					b: 2,
					c: 10,
					d: 1
				});
			});

			// TODO - bit-buffer and binary-parser differ in how they handle bit endianness. Unsure how to handle this. See https://github.com/PretendoNetwork/binary-parser/issues/2
			/*
			it('should parse 2-byte-length bit field sequence', () => {
				const parser1 = new Parser().bit3('a').bit9('b').bit4('c');

				const buf = binaryLiteral('101 111000111 0111');
				expect(parser1.parse(buf)).toEqual({
					a: 5,
					b: 455,
					c: 7
				});

				const parser2 = new Parser()
					.endianness('little')
					.bit3('a')
					.bit9('b')
					.bit4('c');
				expect(parser2.parse(buf)).toEqual({
					a: 7,
					b: 398,
					c: 11
				});
			});
			*/

			// TODO - bit-buffer and binary-parser differ in how they handle bit endianness. Unsure how to handle this. See https://github.com/PretendoNetwork/binary-parser/issues/2
			/*
			it('should parse 4-byte-length bit field sequence', () => {
				const parser1 = new Parser()
					.bit1('a')
					.bit24('b')
					.bit4('c')
					.bit2('d')
					.bit1('e');
				const buf = binaryLiteral('1 101010101010101010101010 1111 01 1');
				expect(parser1.parse(buf)).toEqual({
					a: 1,
					b: 11184810,
					c: 15,
					d: 1,
					e: 1
				});

				const parser2 = new Parser()
					.endianness('little')
					.bit1('a')
					.bit24('b')
					.bit4('c')
					.bit2('d')
					.bit1('e');
				expect(parser2.parse(buf)).toEqual({
					a: 1,
					b: 11184829,
					c: 10,
					d: 2,
					e: 1
				});
			});
			*/

			it('should parse 32-bit fields', () => {
				const parser1 = new Parser().bit32('a');
				const buf1 = binaryLiteral('10110101011101010111001010011101');
				expect(parser1.parse(buf1)).toEqual({ a: 3044373149 });

				const parser2 = new Parser().bit6('a').bit32('b').bit2('c');
				const buf2 = binaryLiteral(
					'101101 10110101011101010111001010011101 11'
				);
				expect(parser2.parse(buf2)).toEqual({ a: 45, b: 3044373149, c: 3 });
			});

			// TODO - bit-buffer and binary-parser differ in how they handle bit endianness. Unsure how to handle this. See https://github.com/PretendoNetwork/binary-parser/issues/2
			/*
			it('should parse arbitrarily large bit field sequence', () => {
				const parser1 = new Parser()
					.bit1('a')
					.bit24('b')
					.bit4('c')
					.bit2('d')
					.bit9('e');
				const buf = binaryLiteral(
					'1 101010101010101010101010 1111 01 110100110'
				);
				expect(parser1.parse(buf)).toEqual({
					a: 1,
					b: 11184810,
					c: 15,
					d: 1,
					e: 422
				});

				const parser2 = new Parser()
					.endianness('little')
					.bit1('a')
					.bit24('b')
					.bit4('c')
					.bit2('d')
					.bit9('e');
				expect(parser2.parse(buf)).toEqual({
					a: 1,
					b: 11184829,
					c: 10,
					d: 2,
					e: 422
				});
			});
			*/

			it('should parse nested bit fields', () => {
				const parser = new Parser().bit1('a').nest('x', {
					type: new Parser().bit2('b').bit4('c').bit1('d')
				});

				const buf = binaryLiteral('11010100');

				expect(parser.parse(buf)).toEqual({
					a: 1,
					x: {
						b: 2,
						c: 10,
						d: 0
					}
				});
			});

			it('should assert bit fields', () => {
				const parser = new Parser()
					.bit4('a', { assert: v => v === 10 })
					.bit3('b', { assert: v => v === 7 })
					.bit1('c', { assert: v => v === 1 });
				const buf = binaryLiteral('1010 111 1');
				expect(parser.parse(buf)).toEqual({ a: 10, b: 7, c: 1 });
			});

			it('should format bit fields', () => {
				const parser = new Parser()
					.bit4('a', { formatter: v => v * 2 })
					.bit3('b', { formatter: v => v * 3 })
					.bit1('c', { formatter: v => v * 4 });
				const buf = binaryLiteral('1010 111 1');
				expect(parser.parse(buf)).toEqual({ a: 20, b: 21, c: 4 });
			});
		});

		describe('String parser', () => {
			it('should parse UTF8 encoded string (ASCII only)', () => {
				const text = 'hello, world';
				const buffer = factory(new TextEncoder().encode(text));
				const parser = Parser.start().string('msg', {
					length: buffer.length,
					encoding: 'utf8'
				});

				expect(parser.parse(buffer).msg).toBe(text);
			});

			it('should parse UTF8 encoded string', () => {
				const text = 'こんにちは、せかい。';
				const buffer = factory(new TextEncoder().encode(text));
				const parser = Parser.start().string('msg', {
					length: buffer.length,
					encoding: 'utf8'
				});

				expect(parser.parse(buffer).msg).toBe(text);
			});

			it('should parse HEX encoded string', () => {
				const text = 'cafebabe';
				const buffer = hexToBuf(text);
				const parser = Parser.start().string('msg', {
					length: buffer.length,
					encoding: 'hex'
				});

				expect(parser.parse(buffer).msg).toBe(text);
			});

			it('should parse variable length string', () => {
				const buffer = hexToBuf('0c68656c6c6f2c20776f726c64');
				const parser = Parser.start()
					.uint8('length')
					.string('msg', { length: 'length', encoding: 'utf8' });

				expect(parser.parse(buffer).msg).toBe('hello, world');
			});

			it('should parse zero terminated string', () => {
				const buffer = hexToBuf('68656c6c6f2c20776f726c6400');
				const parser = Parser.start().string('msg', {
					zeroTerminated: true,
					encoding: 'utf8'
				});

				expect(parser.parse(buffer)).toEqual({ msg: 'hello, world' });
			});

			it('should parser zero terminated fixed-length string', () => {
				const buffer = factory(
					new TextEncoder().encode('abc\u0000defghij\u0000')
				);
				const parser = Parser.start()
					.string('a', { length: 5, zeroTerminated: true })
					.string('b', { length: 5, zeroTerminated: true })
					.string('c', { length: 5, zeroTerminated: true });

				expect(parser.parse(buffer)).toEqual({
					a: 'abc',
					b: 'defgh',
					c: 'ij'
				});
			});

			it('should strip trailing null characters', () => {
				const buffer = hexToBuf('746573740000');
				const parser1 = Parser.start().string('str', {
					length: 6, // * Original test had this at length 7, but that was a bug I think?
					stripNull: false
				});
				const parser2 = Parser.start().string('str', {
					length: 6, // * Original test had this at length 7, but that was a bug I think?
					stripNull: true
				});

				expect(parser1.parse(buffer).str).toBe('test\u0000\u0000');
				expect(parser2.parse(buffer).str).toBe('test');
			});

			it('should parse string greedily with zero-bytes internally', () => {
				const buffer = factory(
					new TextEncoder().encode('abc\u0000defghij\u0000')
				);
				const parser = Parser.start().string('a', { greedy: true });

				expect(parser.parse(buffer)).toEqual({
					a: 'abc\u0000defghij\u0000'
				});
			});
		});

		describe('Bytes parser', () => {
			it('should parse as buffer', () => {
				const parser = new Parser().uint8('len').buffer('raw', {
					length: 'len'
				});

				const hex = 'deadbeefdeadbeef';

				expect(parser.parse(hexToBuf('08' + hex)).raw).toEqual(hexToBuf(hex));
			});

			// TODO - Make this work. Right now ALL `buffer` calls are clones, so this test does nothing. See https://github.com/PretendoNetwork/binary-parser/issues/1
			/*
			it('should clone buffer if options.clone is true', () => {
				const parser = new Parser().buffer('raw', {
					length: 8,
					clone: true
				});

				const buf = hexToBuf('deadbeefdeadbeef');
				const result = parser.parse(buf);
				expect(result.raw).toEqual(buf);
				result.raw[0] = 0xff;
				expect(result.raw).not.toEqual(buf);
			});
			*/

			it('should parse until function returns true when readUntil is function', () => {
				const parser = new Parser()
					.endianness('big')
					.uint8('cmd')
					.buffer('data', {
						readUntil: (item: number) => item === 2
					});

				const result1 = parser.parse(hexToBuf('aa'));
				expect(result1).toEqual({ cmd: 0xaa, data: factory([]) });

				const result2 = parser.parse(hexToBuf('aabbcc'));
				expect(result2).toEqual({ cmd: 0xaa, data: hexToBuf('bbcc') });

				const result3 = parser.parse(hexToBuf('aa02bbcc'));
				expect(result3).toEqual({ cmd: 0xaa, data: factory([]) });

				const result4 = parser.parse(hexToBuf('aabbcc02'));
				expect(result4).toEqual({ cmd: 0xaa, data: hexToBuf('bbcc') });

				const result5 = parser.parse(hexToBuf('aabbcc02dd'));
				expect(result5).toEqual({ cmd: 0xaa, data: hexToBuf('bbcc') });
			});

			it('should return a buffer with same size', () => {
				const bufferParser = new Parser().buffer('buf', {
					readUntil: 'eof',
					formatter: (buffer: Buffer | Uint8Array) => buffer
				});

				const buffer = factory(new TextEncoder().encode('John\0Doe\0'));
				expect(bufferParser.parse(buffer)).toEqual({ buf: buffer });
			});
		});
	});
}

primitiveParserTests('Buffer', arr => Buffer.from(arr));
primitiveParserTests('Uint8Array', arr => Uint8Array.from(arr));
