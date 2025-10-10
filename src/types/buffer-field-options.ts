type BufferFieldOptions = {
	length?: number | string;
	readUntil?: ((byte: number) => boolean) | 'eof';
};

export default BufferFieldOptions;
