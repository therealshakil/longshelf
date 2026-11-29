import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSnapshotLibrary } from '@longshelf/shared/library/snapshot';
import { createSampleLibrary } from '@longshelf/shared/sample';

// Spec 007 FR-001, T035: sample mode and `pnpm dev:calibre` show today's pages and never ask
// for author details. Only the mirror library fetches /api/details.
afterEach(() => vi.unstubAllGlobals());

describe('libraries without the mirror', () => {
	it('never fetch details', async () => {
		const fetch = vi.fn();
		vi.stubGlobal('fetch', fetch);
		const sample = createSampleLibrary();
		const local = createSnapshotLibrary(
			{
				readAt: '2026-11-29T12:00:00Z',
				books: [
					{
						id: 'b1',
						title: 'Dracula',
						authors: [{ id: 'a1', name: 'Bram Stoker', sort: 'Stoker, Bram' }],
						tags: [],
						formats: ['EPUB'],
						addedAt: '2026-11-20',
						isbn: '9780141439846'
					}
				],
				news: []
			},
			{ fileUrl: () => null }
		);
		for (const lib of [sample, local]) {
			const [first] = await lib.authors();
			await lib.author(first.author.id);
			const [book] = await lib.allBooks();
			await lib.book(book.id);
		}
		expect((await local.author('a1'))?.author).toEqual({
			id: 'a1',
			name: 'Bram Stoker',
			sort: 'Stoker, Bram',
			bibliography: []
		});
		expect(fetch).not.toHaveBeenCalled();
	});
});
