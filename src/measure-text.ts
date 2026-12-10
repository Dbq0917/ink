import stringWidth from 'string-width';
import SizedCache from './sized-cache.js';

// Sized by UTF-16 code units of the text.
const cache = new SizedCache<string, Output>(2 ** 20);

type Output = {
	width: number;
	height: number;
};

const measureText = (text: string): Output => {
	if (text.length === 0) {
		return {
			width: 0,
			height: 0,
		};
	}

	const cachedDimensions = cache.get(text);

	if (cachedDimensions) {
		return cachedDimensions;
	}

	let width = 0;
	let height = 1;
	let lineStart = 0;

	for (
		let lineEnd = text.indexOf('\n');
		lineEnd !== -1;
		lineEnd = text.indexOf('\n', lineEnd + 1)
	) {
		width = Math.max(width, stringWidth(text.slice(lineStart, lineEnd)));
		height++;
		lineStart = lineEnd + 1;
	}

	width = Math.max(width, stringWidth(text.slice(lineStart)));
	const dimensions = {width, height};
	cache.set(text, dimensions, text.length);

	return dimensions;
};

export default measureText;
