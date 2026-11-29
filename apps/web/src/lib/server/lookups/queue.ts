/**
 * The lookup queue in D1 (spec 007 data-model "Life of a lookup"). State lives here, so a run
 * that stops halfway loses nothing (FR-007).
 */

const DAY = 86_400_000;
/** Refresh periods (data-model.md; an ASSUMPTION to adjust after the first fill). */
export const REFRESH_HIT_MS = 180 * DAY;
export const REFRESH_MISS_MS = 30 * DAY;
const BACKOFF_MS = [3_600_000, DAY, 7 * DAY];

export type Step = 'work' | 'author';
export interface QueuedBook {
	book_id: string;
	step: Step;
	tries: number;
}

const iso = (ms: number) => new Date(ms).toISOString();

/**
 * Queues books with an ISBN that have no current lookup, and forgets books and authors that
 * have left the library.
 */
export async function reconcile(db: D1Database, now: number) {
	await db.batch([
		db.prepare('DELETE FROM work_detail WHERE book_id NOT IN (SELECT id FROM book)'),
		db.prepare('DELETE FROM lookup_queue WHERE book_id NOT IN (SELECT id FROM book)'),
		db.prepare(
			`DELETE FROM author_detail WHERE author_id NOT IN (
				SELECT json_extract(a.value, '$.id') FROM book, json_each(book.metadata, '$.authors') a)`
		),
		db
			.prepare(
				`INSERT INTO lookup_queue (book_id, step, tries, next_at)
				SELECT b.id, 'work', 0, ?1 FROM book b LEFT JOIN work_detail w ON w.book_id = b.id
				WHERE json_extract(b.metadata, '$.isbn') IS NOT NULL AND (
					w.book_id IS NULL
					OR w.isbn != json_extract(b.metadata, '$.isbn')
					OR (w.ol_work IS NOT NULL AND w.fetched_at < ?2)
					OR (w.ol_work IS NULL AND w.fetched_at < ?3))
				ON CONFLICT (book_id) DO NOTHING`
			)
			.bind(iso(now), iso(now - REFRESH_HIT_MS), iso(now - REFRESH_MISS_MS))
	]);
}

/** Books due now, books part-way through first, so a started book finishes. */
export async function nextBatch(db: D1Database, now: number, limit: number) {
	const { results } = await db
		.prepare(
			`SELECT book_id, step, tries FROM lookup_queue WHERE next_at <= ?
			ORDER BY step = 'author' DESC, next_at, book_id LIMIT ?`
		)
		.bind(iso(now), limit)
		.all<QueuedBook>();
	return results;
}

export async function moveTo(db: D1Database, bookId: string, step: Step) {
	await db.prepare('UPDATE lookup_queue SET step = ? WHERE book_id = ?').bind(step, bookId).run();
}

export async function markDone(db: D1Database, bookId: string) {
	await db.prepare('DELETE FROM lookup_queue WHERE book_id = ?').bind(bookId).run();
}

/** One more try, then wait an hour, a day, then a week. Nothing stored is removed. */
export async function markFailed(db: D1Database, bookId: string, now: number) {
	const row = await db
		.prepare('SELECT tries FROM lookup_queue WHERE book_id = ?')
		.bind(bookId)
		.first<{ tries: number }>();
	if (!row) return;
	const wait = BACKOFF_MS[Math.min(row.tries, BACKOFF_MS.length - 1)];
	await db
		.prepare('UPDATE lookup_queue SET tries = tries + 1, next_at = ? WHERE book_id = ?')
		.bind(iso(now + wait), bookId)
		.run();
}
