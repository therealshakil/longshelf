/**
 * The app Worker's side of spec 006 (contracts/details-api.md): the details document and
 * photos stream from R2, so requests stay inside 10 ms CPU, and Settings reads the service's
 * state and flips its switch. Nothing here calls an outside source (FR-001).
 */
import type { DetailsStatus } from '@longshelf/shared/details';
import { Sha256Schema } from '@longshelf/shared/ingest';
import { detailsKey, portraitKey, removeAll } from './publish.ts';

interface Store {
	db: D1Database;
	bucket: R2Bucket;
}

const notFound = () => new Response('Not found', { status: 404 });

export async function serveDetails(store: Store, request: Request): Promise<Response> {
	const state = await store.db
		.prepare('SELECT enabled, details_sha256 FROM lookup_state WHERE id = 1')
		.first<{ enabled: number; details_sha256: string | null }>();
	if (!state?.enabled || !state.details_sha256) return notFound();
	const etag = `"${state.details_sha256}"`;
	const headers = { etag, 'cache-control': 'private, no-cache' };
	if (request.headers.get('if-none-match') === etag)
		return new Response(null, { status: 304, headers });
	const object = await store.bucket.get(detailsKey(state.details_sha256));
	if (!object) return notFound();
	return new Response(object.body, {
		headers: { ...headers, 'content-type': 'application/json; charset=utf-8' }
	});
}

/** Private, like covers: the app sits behind Access, so no shared cache should keep it. */
export async function servePortrait(store: Store, sha256: string): Promise<Response> {
	if (!Sha256Schema.safeParse(sha256).success)
		return new Response('Not a SHA-256', { status: 400 });
	const object = await store.bucket.get(portraitKey(sha256));
	if (!object) return notFound();
	return new Response(object.body, {
		headers: {
			'content-type': object.httpMetadata?.contentType ?? 'image/jpeg',
			'cache-control': 'private, max-age=31536000, immutable',
			etag: `"${sha256}"`
		}
	});
}

export async function detailsStatus(db: D1Database, now = Date.now()): Promise<DetailsStatus> {
	const [state, authors, total, waiting] = await db.batch<Record<string, unknown>>([
		db.prepare('SELECT enabled, last_run_at, paused FROM lookup_state WHERE id = 1'),
		db.prepare(`SELECT COUNT(*) AS n FROM author_detail WHERE state = 'matched'`),
		db.prepare(
			`SELECT COUNT(DISTINCT json_extract(a.value, '$.id')) AS n
			FROM book, json_each(book.metadata, '$.authors') a WHERE book.is_news = 0`
		),
		db.prepare('SELECT COUNT(*) AS n FROM lookup_queue')
	]);
	const s = state.results[0] as
		{ enabled: number; last_run_at: string | null; paused: string | null } | undefined;
	const paused = s?.paused ? (JSON.parse(s.paused) as Record<string, string>) : {};
	return {
		enabled: Boolean(s?.enabled),
		authorsWithDetails: Number(authors.results[0]?.n ?? 0),
		authorsTotal: Number(total.results[0]?.n ?? 0),
		booksWaiting: Number(waiting.results[0]?.n ?? 0),
		lastRunAt: s?.last_run_at ?? undefined,
		resting: Object.entries(paused)
			.filter(([, until]) => Date.parse(until) > now)
			.map(([source]) => source)
	};
}

/**
 * Off removes everything the service fetched (FR-010, data-model "Off and on"); on lets the
 * next run queue every book again.
 */
export async function setEnabled(store: Store, enabled: boolean) {
	const { db, bucket } = store;
	if (enabled) {
		await db.prepare('UPDATE lookup_state SET enabled = 1 WHERE id = 1').run();
		return { enabled: true as const };
	}
	return { enabled: false as const, removed: await removeAll(db, bucket) };
}
