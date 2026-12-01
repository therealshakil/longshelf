/**
 * Builds the details document the app serves at /api/details (spec 007 research R6,
 * data-model "The details document"), stores it in R2 by its SHA-256, and tidies what no
 * longer belongs. The previous document is kept, so a browser mid-fetch never gets a 404.
 *
 * Types only from `@longshelf/shared`: Zod would add 800 KiB to the lookups Worker. The browser
 * validates the document when it arrives, and the tests validate what this builds. Rows are
 * read in a fixed order, so the same data always gives the same bytes and the same hash.
 */
import type { AuthorDetails, DetailsDocument } from '@longshelf/shared/details';
import type { StoredWriter } from './showcase-run.ts';

export const detailsKey = (sha: string) => `details/${sha}`;
export const portraitKey = (sha: string) => `portrait/${sha}`;

async function sha256Hex(text: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Related writers shown per page (amendment 2, FR-030): in the library, then beyond it. */
export const RELATED_HERE = 6;
export const RELATED_BEYOND = 4;

/**
 * Why a work isn't in the public library yet (spec 008 FR-029, A2-5). US rule (DR-0011): a work
 * first published in year Y is public domain from 1 January of Y + 96 (Y from 1931 to 1977;
 * earlier ones already are). "By" because a work whose copyright wasn't renewed can be free
 * sooner. Published in 1978 or later, the term runs from the author's death and isn't worked out
 * here.
 */
export function notHereReason(year: string | undefined, scan: boolean, nowYear: number): string {
	if (scan) return 'A scan, waiting to be made readable';
	const y = year && /^\d{4}$/.test(year) ? Number(year) : undefined;
	if (y === undefined || y + 96 <= nowYear) return 'No free edition found yet';
	if (y <= 1977) return `Free in the US by ${y + 96}`;
	return 'Still in copyright';
}

/**
 * The public library's stored writer, made into what the page shows: related writers resolved
 * to library authors or Wikipedia, and every work given its reason (the page shows reasons only
 * for works not in the library).
 */
export function showcaseEntry(
	stored: StoredWriter,
	authorByItem: Map<string, string>,
	nowYear: number
): AuthorDetails {
	const { relatedFound = [], bibliography, ...rest } = stored;
	const here: NonNullable<AuthorDetails['related']> = [];
	const beyond: NonNullable<AuthorDetails['related']> = [];
	// Influence before shared movement, whatever order the source gave (stable sort).
	const influenceFirst = [...relatedFound].sort(
		(a, b) => Number(a.how === 'movement') - Number(b.how === 'movement')
	);
	for (const r of influenceFirst) {
		const authorId = authorByItem.get(r.item);
		if (authorId && here.length < RELATED_HERE) here.push({ name: r.name, authorId, note: r.note });
		else if (!authorId && r.article && beyond.length < RELATED_BEYOND)
			beyond.push({
				name: r.name,
				href: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.article)}`,
				note: r.note
			});
	}
	return {
		...rest,
		...(here.length || beyond.length ? { related: [...here, ...beyond] } : {}),
		bibliography: bibliography.map(({ scan, ...w }) => ({
			...w,
			reason: notHereReason(w.year, Boolean(scan), nowYear)
		}))
	};
}

export async function buildDocument(
	db: D1Database,
	now: number,
	opts: { showcase?: boolean } = {}
): Promise<DetailsDocument> {
	const authors = await db
		.prepare(
			`SELECT author_id, details, photo_sha256 FROM author_detail
			WHERE state = 'matched' AND details IS NOT NULL ORDER BY author_id`
		)
		.all<{ author_id: string; details: string; photo_sha256: string | null }>();
	const works = await db
		.prepare(
			`SELECT w.book_id, w.first_year, json_extract(b.metadata, '$.pubYear') AS pub_year
			FROM work_detail w JOIN book b ON b.id = w.book_id
			WHERE w.first_year IS NOT NULL ORDER BY w.book_id`
		)
		.all<{ book_id: string; first_year: number; pub_year: string | null }>();

	const doc: DetailsDocument = {
		version: 1,
		builtAt: new Date(now).toISOString(),
		authors: {},
		works: {}
	};
	const authorByItem = new Map<string, string>();
	if (opts.showcase) {
		const items = await db
			.prepare(
				`SELECT author_id, wikidata FROM author_detail
				WHERE state = 'matched' AND wikidata IS NOT NULL ORDER BY author_id`
			)
			.all<{ author_id: string; wikidata: string }>();
		for (const r of items.results) authorByItem.set(r.wikidata, r.author_id);
	}
	const nowYear = new Date(now).getUTCFullYear();
	for (const r of authors.results) {
		const parsed = JSON.parse(r.details) as AuthorDetails | StoredWriter;
		const details = opts.showcase
			? showcaseEntry(parsed as StoredWriter, authorByItem, nowYear)
			: (parsed as AuthorDetails);
		const { portrait, ...rest } = details;
		doc.authors[r.author_id] =
			portrait && r.photo_sha256
				? { ...rest, portrait: { ...portrait, url: `/api/portraits/${r.photo_sha256}` } }
				: rest;
	}
	for (const w of works.results) {
		const firstYear = String(w.first_year);
		if (firstYear !== w.pub_year) doc.works[w.book_id] = { firstYear };
	}
	return doc;
}

async function listKeys(bucket: R2Bucket, prefix: string) {
	const keys: string[] = [];
	let cursor: string | undefined;
	do {
		const page = await bucket.list({ prefix, cursor });
		keys.push(...page.objects.map((o) => o.key));
		cursor = page.truncated ? page.cursor : undefined;
	} while (cursor);
	return keys;
}

export async function publish(
	db: D1Database,
	bucket: R2Bucket,
	now: number,
	opts: { showcase?: boolean } = {}
) {
	const json = JSON.stringify(await buildDocument(db, now, opts));
	const sha = await sha256Hex(json);
	const state = await db
		.prepare('SELECT details_sha256, previous_sha256 FROM lookup_state WHERE id = 1')
		.first<{ details_sha256: string | null; previous_sha256: string | null }>();
	const current = state?.details_sha256 ?? null;
	if (current === sha) {
		await tidy(db, bucket, [sha, state?.previous_sha256 ?? null]);
		return sha;
	}
	await bucket.put(detailsKey(sha), json, {
		httpMetadata: { contentType: 'application/json; charset=utf-8' }
	});
	await db
		.prepare(
			'UPDATE lookup_state SET previous_sha256 = details_sha256, details_sha256 = ? WHERE id = 1'
		)
		.bind(sha)
		.run();
	await tidy(db, bucket, [sha, current]);
	return sha;
}

/** Deletes documents that are neither current nor previous, and photos no author names. */
async function tidy(db: D1Database, bucket: R2Bucket, keep: (string | null)[]) {
	const docs = new Set(keep.filter(Boolean).map((s) => detailsKey(s!)));
	const named = await db
		.prepare('SELECT DISTINCT photo_sha256 FROM author_detail WHERE photo_sha256 IS NOT NULL')
		.all<{ photo_sha256: string }>();
	const photos = new Set(named.results.map((r) => portraitKey(r.photo_sha256)));
	const stale = [
		...(await listKeys(bucket, 'details/')).filter((k) => !docs.has(k)),
		...(await listKeys(bucket, 'portrait/')).filter((k) => !photos.has(k))
	];
	for (let i = 0; i < stale.length; i += 1000) await bucket.delete(stale.slice(i, i + 1000));
}

async function deletePrefix(bucket: R2Bucket, prefix: string): Promise<number> {
	let removed = 0;
	for (;;) {
		const page = await bucket.list({ prefix });
		if (!page.objects.length) return removed;
		await bucket.delete(page.objects.map((o) => o.key));
		removed += page.objects.length;
	}
}

/** Everything the service fetched, gone (FR-010, data-model "Off and on"). */
export async function removeAll(db: D1Database, bucket: R2Bucket) {
	const authors = await db
		.prepare(`SELECT COUNT(*) AS n FROM author_detail WHERE state = 'matched'`)
		.first<{ n: number }>();
	await db.batch([
		db.prepare(
			`UPDATE lookup_state SET enabled = 0, paused = NULL, details_sha256 = NULL,
			previous_sha256 = NULL WHERE id = 1`
		),
		db.prepare('DELETE FROM work_detail'),
		db.prepare('DELETE FROM author_detail'),
		db.prepare('DELETE FROM lookup_queue')
	]);
	const photos = await deletePrefix(bucket, 'portrait/');
	await deletePrefix(bucket, 'details/');
	return { authors: authors?.n ?? 0, photos };
}
