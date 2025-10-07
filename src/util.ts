export function getLengthFromValueOrFieldName(lengthOrFieldName: number | string, parsed: Record<string, unknown>, currentFieldName: string): number {
	let length = 0;

	if (typeof lengthOrFieldName === 'number') {
		length = lengthOrFieldName;
	} else {
		if (!(lengthOrFieldName in parsed)) {
			throw new Error(`Failed to decode field '${currentFieldName}'. Invalid length, '${lengthOrFieldName}' does not exist or has not been parsed`);
		}

		const parsedValue = parsed[lengthOrFieldName];

		if (typeof parsedValue !== 'number') {
			throw new Error(`Failed to decode field '${currentFieldName}'. Invalid length, '${lengthOrFieldName}' is not a number`);
		}

		length = parsedValue;
	}

	return length;
}
