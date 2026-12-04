import { describe, expect, it } from 'vitest';
import type { Book } from '@longshelf/shared/library';
import { letterGroups, recentGroups, shelfGroups } from './shelf.ts';
import { parsePrefs } from './prefs.ts';

const book = (title: string, addedAt: string, author = 'Austen, Jane', sort?: string): Book => ({
	id: title,
	title,
	sort,
	authors: [{ id: author, name: author, sort: author }],
	tags: [],
	formats: ['EPUB'],
	addedAt
});

const now = new Date('2026-12-05T12:00:00Z');

describe('recentGroups', () => {
	it('puts the last seven days under This week, then one group per month, newest first', () => {
		const groups = recentGroups(
			[
				book('Old', '2025-03-02'),
				book('Fresh', '2026-12-04'),
				book('November', '2026-11-20'),
				book('Also November', '2026-11-02')
			],
			now
		);
		expect(groups.map((g) => [g.label, g.short, g.year, g.items.map((b) => b.title)])).toEqual([
			['This week', 'Now', '2026', ['Fresh']],
			['November 2026', 'Nov', '2026', ['November', 'Also November']],
			['March 2025', 'Mar', '2025', ['Old']]
		]);
	});
});

describe('shelfGroups', () => {
	const books = [
		book('The Waves', '2026-01-01', 'Woolf, Virginia', 'Waves, The'),
		book('Emma', '2026-01-01', 'Austen, Jane'),
		book('1984', '2026-01-01', 'Orwell, George')
	];

	it('by title ignores "The" and files digits under #', () => {
		expect(shelfGroups(books, 'title').map((g) => [g.label, g.items[0].title])).toEqual([
			['#', '1984'],
			['E', 'Emma'],
			['W', 'The Waves']
		]);
	});

	it('by author files under the surname letter', () => {
		expect(shelfGroups(books, 'author').map((g) => [g.label, g.items[0].title])).toEqual([
			['A', 'Emma'],
			['O', '1984'],
			['W', 'The Waves']
		]);
	});

	it('gives the # group a key that is safe in an id', () => {
		expect(letterGroups(['1', 'a'], (s) => s)[0].key).toBe('other');
	});
});

describe('parsePrefs', () => {
	it('falls back to Recent, grid and closed for anything unreadable', () => {
		expect(parsePrefs('{nope')).toEqual({ order: 'recent', view: 'grid', readNextOpen: false });
		expect(parsePrefs('{"order":"title","view":"list","readNextOpen":true}')).toEqual({
			order: 'title',
			view: 'list',
			readNextOpen: true
		});
	});
});
