import { describe, expect, it, vi } from 'vitest';
import type { MirrorCatalog } from '@longshelf/shared/library/catalog';
import { createSampleLibrary } from '@longshelf/shared/sample';
import { fileSize } from '../../src/lib/library/format.ts';
import {
	DETAILS_WAIT_MS,
	downloadName,
	fetchMirror,
	fileUrlFor,
	lazyLibrary,
	SignInNeeded
} from '../../src/lib/library/mirror.ts';

const sha = (c: string) => c.repeat(64);
const catalog: MirrorCatalog = {
	version: 1,
	readAt: '2026-11-24T12:00:00.000Z',
	books: [
		{
			id: 'b1',
			title: 'Dracula',
			authors: [{ id: 'a1', name: 'Bram Stoker', sort: 'Stoker, Bram' }],
			tags: [],
			formats: ['PDF', 'KEPUB', 'EPUB'],
			addedAt: '2026-11-20'
		}
	],
	news: [],
	files: {
		b1: [
			{ format: 'PDF', sha256: sha('a'), size: 1 },
			{ format: 'KEPUB', sha256: sha('b'), size: 1 },
			{ format: 'EPUB', sha256: sha('c'), size: 1 }
		]
	}
};

const respond = (res: Response, details: Response | Error = new Response(null, { status: 404 })) =>
	vi.fn(async (url: string) => {
		if (url !== '/api/details') return res;
		if (details instanceof Error) throw details;
		return details;
	}) as unknown as typeof fetch;

const detailsDoc = {
	version: 1,
	builtAt: '2026-11-29T12:00:00Z',
	authors: {
		a1: {
			lifeDates: '1847–1912 · Irish author',
			bibliography: [{ title: 'Dracula', year: '1897' }]
		}
	},
	works: { b1: { firstYear: '1897' } }
};

describe('mirror library', () => {
	it('opens EPUB first, then KEPUB, and nothing else', () => {
		expect(fileUrlFor(catalog, 'b1')).toBe(`/api/files/${sha('c')}`);
		const kepubOnly = { ...catalog, files: { b1: catalog.files.b1.slice(0, 2) } };
		expect(fileUrlFor(kepubOnly, 'b1')).toBe(`/api/files/${sha('b')}`);
		expect(fileUrlFor({ ...catalog, files: { b1: [catalog.files.b1[0]] } }, 'b1')).toBeNull();
	});

	it('serves the catalogue through the snapshot code, with when it was read', async () => {
		const lib = await fetchMirror(respond(Response.json(catalog)));
		expect((await lib.allBooks()).map((b) => b.title)).toEqual(['Dracula']);
		expect(await lib.syncStatus()).toEqual({ state: 'up-to-date', lastSync: catalog.readAt });
		expect(await lib.bookFileUrl('b1')).toBe(`/api/files/${sha('c')}`);
	});

	it('is empty, needing attention, before the first upload', async () => {
		const lib = await fetchMirror(respond(new Response(null, { status: 404 })));
		expect(await lib.allBooks()).toEqual([]);
		expect((await lib.syncStatus()).state).toBe('attention');
	});

	it('asks to sign in again when Access redirects', async () => {
		await expect(
			fetchMirror(respond(new Response(null, { status: 302, headers: { location: '/x' } })))
		).rejects.toBeInstanceOf(SignInNeeded);
	});

	it('loads once, and retries after a failure', async () => {
		const load = vi
			.fn()
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValue(createSampleLibrary());
		const lib = lazyLibrary(load);
		await expect(lib.allBooks()).rejects.toThrow('offline');
		expect((await lib.allBooks()).length).toBeGreaterThan(0);
		await lib.syncStatus();
		expect(load).toHaveBeenCalledTimes(2);
	});
});

describe('author details (spec 007)', () => {
	it('merges the details document into author and book pages', async () => {
		const lib = await fetchMirror(respond(Response.json(catalog), Response.json(detailsDoc)));
		const page = await lib.author('a1');
		expect(page?.author.lifeDates).toBe('1847–1912 · Irish author');
		expect(page?.author.bibliography).toEqual([
			{ title: 'Dracula', year: '1897', ownedBookId: 'b1' }
		]);
		expect((await lib.book('b1'))?.book.firstYear).toBe('1897');
	});

	it("shows today's pages, with no message, when details are missing, malformed or unreachable", async () => {
		for (const details of [
			new Response(null, { status: 404 }),
			Response.json({ version: 2 }),
			new Error('offline')
		]) {
			const lib = await fetchMirror(respond(Response.json(catalog), details));
			expect((await lib.author('a1'))?.author.bibliography).toEqual([]);
			expect((await lib.syncStatus()).state).toBe('up-to-date');
		}
	});

	it('never waits on details that do not answer', async () => {
		vi.useFakeTimers();
		try {
			const f = vi.fn(async (url: string) =>
				url === '/api/details' ? new Promise<Response>(() => {}) : Response.json(catalog)
			) as unknown as typeof fetch;
			const loading = fetchMirror(f);
			await vi.advanceTimersByTimeAsync(DETAILS_WAIT_MS);
			const lib = await loading;
			expect((await lib.author('a1'))?.author.bibliography).toEqual([]);
		} finally {
			vi.useRealTimers();
		}
	});
});

describe('saving a copy', () => {
	it('lists every format with a download link named Title - Author', async () => {
		const lib = await fetchMirror(respond(Response.json(catalog)));
		const files = await lib.files!('b1');
		expect(files.map((f) => f.format)).toEqual(['PDF', 'KEPUB', 'EPUB']);
		expect(files[0].url).toBe(
			`/api/files/${sha('a')}?download=${encodeURIComponent('Dracula - Bram Stoker.pdf')}`
		);
		expect(downloadName(catalog.books[0], 'KEPUB')).toBe('Dracula - Bram Stoker.kepub.epub');
		expect(await lib.files!('missing')).toEqual([]);
	});

	it('writes sizes in plain words', () => {
		expect(fileSize(512)).toBe('512 bytes');
		expect(fileSize(240_000)).toBe('240 KB');
		expect(fileSize(1_200_000)).toBe('1.2 MB');
	});
});
