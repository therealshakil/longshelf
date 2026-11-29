import { describe, expect, it } from 'vitest';
import type { Book } from '@longshelf/shared/library';
import { downloadedItems } from '#lib/offline/downloaded.ts';
import type { DownloadEntry } from '#lib/offline/downloads.ts';

const entry = (bookId: string, savedAt: string, size = 100): DownloadEntry => ({
	bookId,
	title: `Title ${bookId}`,
	format: 'EPUB',
	size,
	savedAt,
	fileUrl: `/api/files/${bookId}`
});
const book = (id: string) => ({ id, title: `Book ${id}`, authors: [] }) as unknown as Book;

describe('downloadedItems (spec 006 US1)', () => {
	const books = new Map(['a', 'b', 'c', 'd'].map((id) => [id, book(id)]));

	it('puts read books first, most recent first, then unread by newest download', () => {
		const { items } = downloadedItems(
			[
				entry('a', '2026-11-01T00:00:00Z'),
				entry('b', '2026-11-20T00:00:00Z'),
				entry('c', '2026-11-10T00:00:00Z'),
				entry('d', '2026-11-05T00:00:00Z')
			],
			books,
			new Map([
				['a', '2026-11-25T00:00:00Z'],
				['c', '2026-11-27T00:00:00Z']
			])
		);
		expect(items.map((i) => i.book.id)).toEqual(['c', 'a', 'b', 'd']);
	});

	it('totals count and size', () => {
		const r = downloadedItems(
			[entry('a', '2026-11-01T00:00:00Z', 1_400_000), entry('b', '2026-11-02T00:00:00Z', 600_000)],
			books,
			new Map()
		);
		expect(r.count).toBe(2);
		expect(r.totalSize).toBe(2_000_000);
	});

	it('keeps a download whose book left the library, under its saved title', () => {
		const { items } = downloadedItems([entry('gone', '2026-11-01T00:00:00Z')], books, new Map());
		expect(items[0].book.title).toBe('Title gone');
		expect(items[0].book.authors).toEqual([]);
	});

	it('lists a book once if two files are kept, the newest', () => {
		const { items, count } = downloadedItems(
			[
				entry('a', '2026-11-01T00:00:00Z', 1),
				{ ...entry('a', '2026-11-03T00:00:00Z', 2), fileUrl: '/x' }
			],
			books,
			new Map()
		);
		expect(count).toBe(1);
		expect(items[0].entry.size).toBe(2);
	});
});
