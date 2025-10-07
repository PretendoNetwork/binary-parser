import eslintConfig from '@pretendonetwork/eslint-config';

export default [
	...eslintConfig,
	{
		rules: {
			'@stylistic/member-delimiter-style': ['error', {
				multiline: {
					delimiter: 'semi',
					requireLast: true
				},
				singleline: {
					delimiter: 'semi',
					requireLast: true
				}
			}]
		}
	}
];