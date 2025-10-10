// * Taken from https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/encoding#value
type TextDecoderEncoding =
	'utf-8' | 'utf-16be' | 'utf-16le' |

	// * Legacy single-byte encodings
	'ibm866' | 'iso-8859-2' | 'iso-8859-3' | 'iso-8859-4' | 'iso-8859-5' |
	'iso-8859-6' | 'iso-8859-7' | 'iso-8859-8' | 'iso-8859-8i' | 'iso-8859-10' |
	'iso-8859-13' | 'iso-8859-14' | 'iso-8859-15' | 'iso-8859-16' |
	'koi8-r' | 'koi8-u' | 'macintosh' |
	'windows-874' | 'windows-1250' | 'windows-1251' | 'windows-1252' |
	'windows-1253' | 'windows-1254' | 'windows-1255' | 'windows-1256' |
	'windows-1257' | 'windows-1258' | 'x-mac-cyrillic' |

	// * Legacy multi-byte Chinese
	'gbk' | 'gb18030' | 'big5' |

	// * Legacy multi-byte Japanese
	'euc-jp' | 'iso-2022-jp' | 'shift-jis' |

	// * Legacy multi-byte Korean
	'euc-kr' |

	// * Miscellaneous
	'x-user-defined' | 'replacement';

type StringFieldOptions = {
	length?: number | string;
	zeroTerminated?: boolean;
	encoding?: TextDecoderEncoding | BufferEncoding;
	stripNull?: boolean;
	greedy?: boolean;
};

export default StringFieldOptions;
