import { describe, expect, it } from 'vitest';
import { coverInitial } from '#lib/library/format.ts';

describe('coverInitial (spec 006 FR-019)', () => {
	it.each([
		['The Odyssey', 'O'],
		['A Tale of Two Cities', 'T'],
		['An Essay on Man', 'E'],
		['To the Lighthouse', 'T'],
		['the king in yellow', 'K'],
		['Anna Karenina', 'A'],
		['Theogony', 'T'],
		['The', 'T'],
		['  Middlemarch ', 'M'],
		['', '']
	])('%j → %j', (title, letter) => {
		expect(coverInitial(title)).toBe(letter);
	});
});
