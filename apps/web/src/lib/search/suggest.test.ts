import type { Author, Book } from '@longshelf/shared/library';
import { describe, expect, it } from 'vitest';
import { createSuggest, MAX_BOOKS, MAX_WRITERS, type WriterEntry } from './suggest.ts';

const writer = (
	id: string,
	name: string,
	sort: string,
	bookCount: number,
	lifeDates?: string
): WriterEntry => ({
	author: { id, name, sort, lifeDates, bibliography: [] } as Author,
	bookCount
});

const book = (
	id: string,
	title: string,
	authorId: string,
	authorName: string,
	tags: string[] = []
): Book => ({
	id,
	title,
	authors: [{ id: authorId, name: authorName, sort: authorName }],
	tags,
	formats: ['EPUB'],
	addedAt: '2026-01-01'
});

const writers: WriterEntry[] = [
	writer('w-dubois', 'W. E. B. Du Bois', 'Du Bois, W. E. B.', 14, '1868–1963'),
	writer('w-dunbar', 'Paul Laurence Dunbar', 'Dunbar, Paul Laurence', 19, '1872–1906'),
	writer('w-dumas', 'Alexandre Dumas', 'Dumas, Alexandre', 61, '1802–1870'),
	writer('w-duval', 'Jeanne Duval', 'Duval, Jeanne', 1),
	writer('w-bronte', 'Charlotte Brontë', 'Brontë, Charlotte', 4, '1816–1855')
];

const books: Book[] = [
	book('b-souls', 'The Souls of Black Folk', 'w-dubois', 'W. E. B. Du Bois', ['Essays', 'Harlem']),
	book('b-darkwater', 'Darkwater', 'w-dubois', 'W. E. B. Du Bois', ['Essays']),
	book('b-fleece', 'The Quest of the Silver Fleece', 'w-dubois', 'W. E. B. Du Bois', ['Novel']),
	book('b-monte', 'The Count of Monte Cristo', 'w-dumas', 'Alexandre Dumas', ['Adventure']),
	book('b-kreivi', 'Monte-Criston kreivi', 'w-dumas', 'Alexandre Dumas', ['Adventure']),
	book('b-sport', 'The Sport of the Gods', 'w-dunbar', 'Paul Laurence Dunbar', ['Harlem']),
	book('b-jane', 'Jane Eyre', 'w-bronte', 'Charlotte Brontë', ['Gothic'])
];

const suggest = createSuggest(books, writers);

describe('createSuggest', () => {
	it('stays quiet below 2 trimmed characters', () => {
		expect(suggest('')).toBeNull();
		expect(suggest('   ')).toBeNull();
		expect(suggest('d')).toBeNull();
		expect(suggest(' d ')).toBeNull();
	});

	it('returns capped writers and books with full totals', () => {
		const res = suggest('du');
		expect(res).not.toBeNull();
		expect(res!.writers).toHaveLength(MAX_WRITERS);
		expect(res!.totalWriters).toBe(4);
		expect(res!.books).toHaveLength(MAX_BOOKS);
		expect(res!.totalBooks).toBe(6);
	});

	it('matches accents and minor typos for writers and books', () => {
		const accent = suggest('bronte');
		expect(accent?.writers.map((w) => w.author.id)).toEqual(['w-bronte']);
		expect(accent?.books.map((b) => b.book.id)).toEqual(['b-jane']);

		const typo = suggest('charlote');
		expect(typo?.writers.map((w) => w.author.id)).toEqual(['w-bronte']);
	});

	it('marks tag-only book matches without flagging title or author matches', () => {
		const tagRes = suggest('harlem');
		expect(tagRes?.writers).toEqual([]);
		expect(tagRes?.books.length).toBe(2);
		expect(tagRes?.books.every((b) => b.tagOnly)).toBe(true);

		const titleRes = suggest('souls');
		expect(titleRes?.books[0].book.id).toBe('b-souls');
		expect(titleRes?.books[0].tagOnly).toBe(false);
	});

	it('puts an exact writer match first', () => {
		const res = suggest('Alexandre Dumas');
		expect(res?.writers[0].author.id).toBe('w-dumas');
	});

	it('returns an empty result set when nothing matches a valid query', () => {
		const res = suggest('xylophone');
		expect(res).toEqual({
			query: 'xylophone',
			writers: [],
			totalWriters: 0,
			books: [],
			totalBooks: 0
		});
	});
});
