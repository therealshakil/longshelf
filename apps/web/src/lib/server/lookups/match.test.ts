import { describe, expect, it } from 'vitest';
import { namesAgree, nameKey, pairAuthor, resolve } from './match.ts';

describe('names (research R9)', () => {
	it('turns "Last, First" around', () => {
		expect(nameKey('Austen, Jane')).toEqual(['jane', 'austen']);
		expect(namesAgree('Austen, Jane', 'Jane Austen')).toBe(true);
	});

	it('lets initials stand for names', () => {
		expect(namesAgree('H. G. Wells', 'Herbert George Wells')).toBe(true);
		expect(namesAgree('H. G. Wells', 'Herbert Wells')).toBe(true);
		expect(namesAgree('H. G. Wells', 'Henry James Wells')).toBe(false);
	});

	it('ignores accents and punctuation', () => {
		expect(namesAgree('Émile Zola', 'Emile Zola')).toBe(true);
		expect(namesAgree('Gabriel García Márquez', 'Gabriel Garcia Marquez')).toBe(true);
	});

	it('allows a missing middle name, never a different first or last', () => {
		expect(namesAgree('Mary Shelley', 'Mary Wollstonecraft Shelley')).toBe(true);
		expect(namesAgree('Mary Shelley', 'Percy Bysshe Shelley')).toBe(false);
		expect(namesAgree('Jane Austen', 'Jane Eyre')).toBe(false);
		expect(namesAgree('Homer', 'Homer Simpson')).toBe(false);
	});
});

describe('pairAuthor', () => {
	const work = [
		{ key: 'OL1A', name: 'Mary Shelley' },
		{ key: 'OL2A', name: 'Percy Bysshe Shelley' }
	];

	it('pairs with the agreeing author on the same work', () => {
		expect(pairAuthor('Shelley, Mary', work)?.key).toBe('OL1A');
	});

	it('pairs with nobody when no author on the book agrees', () => {
		expect(pairAuthor('Jane Austen', work)).toBeNull();
		expect(pairAuthor('Jane Austen', [])).toBeNull();
	});

	it('pairs with nobody when two agree', () => {
		expect(
			pairAuthor('John Smith', [
				{ key: 'OL1A', name: 'John Smith' },
				{ key: 'OL2A', name: 'J. Smith' }
			])
		).toBeNull();
	});
});

describe('resolve', () => {
	it('is matched by one Wikidata item, however many books lead to it', () => {
		expect(resolve(['Q36322', 'Q36322'])).toEqual({ state: 'matched', item: 'Q36322' });
	});
	it('is a conflict when books lead to two items, as two John Smiths would', () => {
		expect(resolve(['Q90000001', 'Q90000002'])).toEqual({ state: 'conflict' });
	});
	it('is unmatched with no item', () => {
		expect(resolve([])).toEqual({ state: 'unmatched' });
	});
});
