type NumberFieldOptions = {
	min?: number;
	max?: number;
	formatter?: (value: number) => any;
	assert?: (value: number) => boolean;
};

export default NumberFieldOptions;
