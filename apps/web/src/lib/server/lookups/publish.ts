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

export const detailsKey = (sha: string) => `details/${sha}`;
export const portraitKey = (sha: string) => `portrait/${sha}`;

async function sha256Hex(text: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function buildDocument(db: D1Database, now: number): Promise<DetailsDocument> {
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
	for (const r of authors.results) {
		const details = JSON.parse(r.details) as AuthorDetails;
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

export async function publish(db: D1Database, bucket: R2Bucket, now: number) {
	const json = JSON.stringify(await buildDocument(db, now));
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
