import { describe, expect, it } from 'vitest';
import { headingLetter } from './letter-rail.ts';

describe('headingLetter', () => {
	it('files accented and non-letter titles sensibly', () => {
		expect(headingLetter('émile')).toBe('E');
		expect(headingLetter('1984')).toBe('#');
	});
});
