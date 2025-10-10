type BigIntFieldOptions = {
	min?: bigint;
	max?: bigint;
	formatter?: (value: bigint) => any;
	assert?: (value: bigint) => boolean;
};

export default BigIntFieldOptions;
