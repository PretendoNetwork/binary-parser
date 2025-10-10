type BufferFieldOptions = {
	length?: number | string;
	readUntil?: ((byte: number) => boolean) | 'eof';
	formatter?: (buffer: Buffer | Uint8Array) =>  Buffer | Uint8Array;
};

export default BufferFieldOptions;
