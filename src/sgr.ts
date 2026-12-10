/* eslint-disable no-bitwise, no-control-regex, regexp/no-control-character, unicorn/prefer-switch -- SGR parsing needs the ESC control character, a flat code switch, and a compact attribute bitmask. */
export const sgrOnlyText = /^(?:[\P{Control}\n]|\u{1B}\[[\d;]*m)*$/u;
export const sgrOnlyTextWithTabs = /^(?:[\P{Control}\t\n]|\u{1B}\[[\d;]*m)*$/u;
export const markRegex = /\p{Mark}/u;

const INTENSITY = 1;
const ITALIC = 1 << 1;
const UNDERLINE = 1 << 2;
const BLINK = 1 << 3;
const INVERSE = 1 << 4;
const HIDDEN = 1 << 5;
const STRIKE = 1 << 6;

// Each line of wrapped text usually opens and closes its own styles. Such a
// block can be split as text instead of tokenizing every character. Lines that
// leave a style open across a newline still take the general path.
export const isSelfContainedSgrLine = (line: string): boolean => {
	let hasForeground = false;
	let hasBackground = false;
	let attributes = 0;

	for (const match of line.matchAll(/\u{1B}\[(?<parameters>[\d;]*)m/gu)) {
		const parameters = match.groups!['parameters']!.split(';').map(Number);

		for (let index = 0; index < parameters.length; index++) {
			const parameter = parameters[index]!;

			if (parameter === 0) {
				hasForeground = false;
				hasBackground = false;
				attributes = 0;
			} else if (parameter === 39) {
				hasForeground = false;
			} else if (parameter === 49) {
				hasBackground = false;
			} else if (parameter >= 30 && parameter <= 37) {
				hasForeground = true;
			} else if (parameter >= 40 && parameter <= 47) {
				hasBackground = true;
			} else if (parameter >= 90 && parameter <= 97) {
				hasForeground = true;
			} else if (parameter >= 100 && parameter <= 107) {
				hasBackground = true;
			} else if (parameter === 38 || parameter === 48) {
				if (parameters[index + 1] === 5) {
					index += 2;
				} else if (parameters[index + 1] === 2) {
					index += 4;
				} else {
					index += 1;
				}

				if (parameter === 38) {
					hasForeground = true;
				} else {
					hasBackground = true;
				}
			} else if (parameter === 1 || parameter === 2) {
				attributes |= INTENSITY;
			} else if (parameter === 22) {
				attributes &= ~INTENSITY;
			} else if (parameter === 3) {
				attributes |= ITALIC;
			} else if (parameter === 23) {
				attributes &= ~ITALIC;
			} else if (parameter === 4) {
				attributes |= UNDERLINE;
			} else if (parameter === 24) {
				attributes &= ~UNDERLINE;
			} else if (parameter === 5 || parameter === 6) {
				attributes |= BLINK;
			} else if (parameter === 25) {
				attributes &= ~BLINK;
			} else if (parameter === 7) {
				attributes |= INVERSE;
			} else if (parameter === 27) {
				attributes &= ~INVERSE;
			} else if (parameter === 8) {
				attributes |= HIDDEN;
			} else if (parameter === 28) {
				attributes &= ~HIDDEN;
			} else if (parameter === 9) {
				attributes |= STRIKE;
			} else if (parameter === 29) {
				attributes &= ~STRIKE;
			}
		}
	}

	return !hasForeground && !hasBackground && attributes === 0;
};
