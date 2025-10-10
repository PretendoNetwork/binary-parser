import { getLengthFromValueOrFieldName } from '@/util';
import type { BitStream } from 'bit-buffer';
import type StringFieldOptions from '@/types/string-field-options';

const BUFFER_TO_TEXT_DECODER_ENCODING: Record<string, string> = {
	'utf8': 'utf-8',
	'utf-8': 'utf-8',
	'utf16le': 'utf-16le',
	'utf-16le': 'utf-16le',
	'ucs2': 'utf-16le',
	'ucs-2': 'utf-16le',
	'ascii': 'windows-1252',
	'latin1': 'windows-1252'
};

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

	private getTextEncoding(encoding?: string): string {
		if (!encoding) {
			return 'utf-8';
		}

		const mapped = BUFFER_TO_TEXT_DECODER_ENCODING[encoding.toLowerCase()];
		if (mapped) {
			return mapped;
		}

		return encoding;
	}

	private decodeString(bytes: Uint8Array, encoding?: string): string {
		encoding = this.getTextEncoding(encoding);

		// * TextDecoder doesn't support the special Buffer encoding types, so
		// * handle those manually
		try {
			if (encoding === 'hex') {
				return Array.from(bytes).map(byte => byte.toString(16).padStart(2, '0')).join('');
			}

			if (encoding === 'base64' || encoding === 'base64url') {
				const binaryString = String.fromCharCode(...bytes);
				const base64 = btoa(binaryString);

				if (encoding === 'base64url') {
					return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
				}

				return base64;
			}

			const decoder = new TextDecoder(encoding);
			return decoder.decode(bytes);
		} catch {
			throw new Error(`Failed to decode field '${this.name}'. '${encoding}' is not a supported encoding`);
		}
	}

	private encodeString(string: string, encoding?: string): Uint8Array {
		encoding = this.getTextEncoding(encoding);

		// * ASCII should be comaptible with utf-8
		if (encoding === 'utf-8' || encoding === 'utf8' || encoding === 'ascii') {
			return new TextEncoder().encode(string);
		}

		// * TextEncoder ONLY supports utf-8 encodings, so have get to
		// * handle other encodings manually

		if (encoding === 'hex') {
			return new Uint8Array(string.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
		}

		if (encoding === 'base64' || encoding === 'base64url') {
			const base64 = encoding === 'base64url' ? string.replace(/-/g, '+').replace(/_/g, '/') : string;
			return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
		}

		if (encoding === 'utf-16le' || encoding === 'utf16le' || encoding === 'ucs2' || encoding === 'ucs-2') {
			const buffer = new ArrayBuffer(string.length * 2);
			const view = new DataView(buffer);
			[...string].forEach((c, i) => view.setUint16(i * 2, c.charCodeAt(0), true));

			return new Uint8Array(buffer);
		}

		if (encoding === 'utf-16be') {
			const buffer = new ArrayBuffer(string.length * 2);
			const view = new DataView(buffer);
			[...string].forEach((c, i) => view.setUint16(i * 2, c.charCodeAt(0), false));

			return new Uint8Array(buffer);
		}

		if (encoding === 'latin1') {
			return Uint8Array.from(string, c => c.charCodeAt(0) & 0xFF);
		}

		// TODO - Support more encodings
		throw new Error(`Failed to encode field '${this.name}'. '${encoding}' is not a supported encoding`);
	}

	private getTerminatorSize(encoding?: string): number {
		const normalizedEncoding = this.getTextEncoding(encoding);

		if (normalizedEncoding === 'utf-16le' || normalizedEncoding === 'utf-16be') {
			return 2;
		}

		return 1;
	}

	parse(stream: BitStream, parsed: Record<string, unknown>): string {
		let string: string;

		if (this.options.zeroTerminated) {
			const terminatorSize = this.getTerminatorSize(this.options.encoding);
			const bytes: number[] = [];

			while (true) {
				const byte = stream.readUint8();
				bytes.push(byte);

				if (this.options.length && bytes.length === this.options.length) {
					break;
				}

				if (bytes.length >= terminatorSize) {
					const isTerminator = bytes.slice(-terminatorSize).every(b => b === 0);

					if (isTerminator) {
						bytes.splice(-terminatorSize, terminatorSize);
						break;
					}
				}
			}

			string = this.decodeString(new Uint8Array(bytes), this.options.encoding);
		} else if (this.options.length) {
			const length = getLengthFromValueOrFieldName(this.options.length!, parsed, this.name);
			const bytes = new Uint8Array(stream.readArrayBuffer(length));

			string = this.decodeString(bytes, this.options.encoding);
		} else if (this.options.greedy) {
			const byteLength = stream.length / 8;
			const remaining = byteLength - stream.byteIndex;
			const bytes = new Uint8Array(stream.readArrayBuffer(remaining));

			string = this.decodeString(bytes, this.options.encoding);
		} else {
			throw new Error(`Failed to decode field '${this.name}'. One of 'options.length', 'options.zeroTerminated' or 'options.greedy' must be set`);
		}

		if (this.options.stripNull) {
			string = string.replace(/\0.*$/, '');
		}

		return string;
	}

	encode(stream: BitStream, parsed: Record<string, unknown>): void {
		if (this.options.length === undefined && this.options.zeroTerminated === undefined) {
			throw new Error(`Failed to encode field '${this.name}'. One of 'options.length' or 'options.zeroTerminated' must be set`);
		}

		if (this.options.zeroTerminated) {
			const stringBytes = this.encodeString(parsed[this.name] as string, this.options.encoding);
			const terminatorSize = this.getTerminatorSize(this.options.encoding);
			stringBytes.forEach(byte => stream.writeUint8(byte));

			for (let i = 0; i < terminatorSize; i++) {
				stream.writeUint8(0);
			}
		} else {
			const length = getLengthFromValueOrFieldName(this.options.length!, parsed, this.name);
			const stringBytes = this.encodeString(parsed[this.name] as string, this.options.encoding);
			const terminatedBuffer = new Uint8Array(length);

			terminatedBuffer.set(stringBytes);
			terminatedBuffer.forEach(byte => stream.writeUint8(byte));
		}
	}
}
