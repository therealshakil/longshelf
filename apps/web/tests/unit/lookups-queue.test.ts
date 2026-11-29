import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
	markDone,
	markFailed,
	nextBatch,
	reconcile,
	REFRESH_HIT_MS,
	REFRESH_MISS_MS
} from '../../src/lib/server/lookups/queue.ts';
import { mirrorEnv } from './mirror-env.ts';

let env: Awaited<ReturnType<typeof mirrorEnv>>;
let db: D1Database;
beforeAll(async () => {
	env = await mirrorEnv();
	db = env.store.db;
}, 60_000);
afterAll(() => env?.dispose());
beforeEach(() => env.reset());

const NOW = Date.parse('2026-11-29T12:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();

async function addBook(id: string, isbn?: string, authorId = 'a1') {
	const metadata = { id, title: id, isbn, authors: [{ id: authorId, name: 'Jane Austen' }] };
	await db
		.prepare(
			`INSERT INTO book (id, metadata, metadata_hash, is_news, updated_at) VALUES (?, ?, 'h', 0, ?)`
		)
		.bind(id, JSON.stringify(metadata), iso(NOW))
		.run();
}

async function addWork(bookId: string, isbn: string, olWork: string | null, fetchedAt: number) {
	await db
		.prepare(
			`INSERT INTO work_detail (book_id, isbn, ol_work, fetched_at) VALUES (?, ?, ?, ?)`
		)
		.bind(bookId, isbn, olWork, iso(fetchedAt))
		.run();
}

const queued = async () =>
	(await db.prepare('SELECT book_id FROM lookup_queue ORDER BY book_id').all<{ book_id: string }>())
		.results.map((r) => r.book_id);

describe('reconcile', () => {
	it('queues books with an ISBN and no current lookup', async () => {
		await addBook('new', '9780141439518');
		await addBook('no-isbn');
		await addBook('fresh-hit', '9780141439471');
		await addWork('fresh-hit', '9780141439471', 'OL1W', NOW - 1000);
		await addBook('old-hit', '9780141439600');
		await addWork('old-hit', '9780141439600', 'OL2W', NOW - REFRESH_HIT_MS - 1000);
		await addBook('old-miss', '9780142437247');
		await addWork('old-miss', '9780142437247', null, NOW - REFRESH_MISS_MS - 1000);
		await addBook('isbn-changed', '9780141439846');
		await addWork('isbn-changed', '9780141439518', 'OL3W', NOW - 1000);
		await reconcile(db, NOW);
		expect(await queued()).toEqual(['isbn-changed', 'new', 'old-hit', 'old-miss']);
	});

	it('forgets books and authors that left the library', async () => {
		await addWork('gone', '9780141439518', 'OL1W', NOW);
		await db
			.prepare(`INSERT INTO lookup_queue (book_id, step, next_at) VALUES ('gone', 'work', ?)`)
			.bind(iso(NOW))
			.run();
		await addBook('kept', '9780141439471', 'a-kept');
		await db
			.prepare(
				`INSERT INTO author_detail (author_id, state, fetched_at) VALUES ('a-kept', 'unmatched', ?), ('a-gone', 'unmatched', ?)`
			)
			.bind(iso(NOW), iso(NOW))
			.run();
		await reconcile(db, NOW);
		expect(await queued()).toEqual(['kept']);
		const authors = await db.prepare('SELECT author_id FROM author_detail').all();
		expect(authors.results).toEqual([{ author_id: 'a-kept' }]);
		expect(await db.prepare(`SELECT * FROM work_detail WHERE book_id = 'gone'`).first()).toBeNull();
	});
});

describe('nextBatch, markFailed, markDone', () => {
	it('backs off an hour, a day, then a week, and never removes the book', async () => {
		await addBook('b', '9780141439518');
		await reconcile(db, NOW);
		await markFailed(db, 'b', NOW);
		expect(await nextBatch(db, NOW + 3_599_000, 10)).toEqual([]);
		expect(await nextBatch(db, NOW + 3_600_000, 10)).toEqual([
			{ book_id: 'b', step: 'work', tries: 1 }
		]);
		await markFailed(db, 'b', NOW);
		const day = await db.prepare(`SELECT next_at FROM lookup_queue`).first<{ next_at: string }>();
		expect(day?.next_at).toBe(iso(NOW + 86_400_000));
		await markFailed(db, 'b', NOW);
		await markFailed(db, 'b', NOW);
		const week = await db.prepare(`SELECT next_at FROM lookup_queue`).first<{ next_at: string }>();
		expect(week?.next_at).toBe(iso(NOW + 7 * 86_400_000));
		await markDone(db, 'b');
		expect(await queued()).toEqual([]);
	});

	it('takes books part-way through first, up to the limit', async () => {
		await addBook('a', '9780141439518');
		await addBook('b', '9780141439471');
		await addBook('c', '9780141439600');
		await reconcile(db, NOW);
		await db.prepare(`UPDATE lookup_queue SET step = 'author' WHERE book_id = 'c'`).run();
		expect((await nextBatch(db, NOW, 2)).map((r) => r.book_id)).toEqual(['c', 'a']);
	});
});
