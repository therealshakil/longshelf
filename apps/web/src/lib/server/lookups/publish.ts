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
export const RELATED_BEYOND = 6;
/**
 * What the owner has checked for one writer's page (amendment 3, FR-037), from
 * `docs/showcase/writer-review.csv`. Matched by exact name, ignoring case. It removes or
 * reorders what the lookups found, and never adds (FR-027).
 */
export interface WriterReview {
	/** Related writers, places and works to leave out. */
	related?: string[];
	places?: string[];
	works?: string[];
	/** Leave Wikidata's description out of the life line, keeping the dates. */
	description?: boolean;
	/** Related writers to show first, in this order. */
	pin?: string[];
}

/** The public library's own build settings, passed to `publish`. */
export interface ShowcaseBuild {
	/** Reviews by Calibre author name. */
	reviews?: Record<string, WriterReview>;
}

/**
 * Why a work isn't in the public library yet (spec 008 FR-029, A2-5). US rule (DR-0011): a work
 * first published in year Y is public domain from 1 January of Y + 96 (Y from 1931 to 1977;
 * earlier ones already are). "By" because a work whose copyright wasn't renewed can be free
 * sooner. A year after the writer's death is almost always a reprint, a collection or a
 * posthumous first edition, which the year alone can't settle: no reason (amendment 3, FR-035).
 * Published in 1978 or later in the writer's life, the term runs from their death.
 */
export function notHereReason(
	year: string | undefined,
	scan: boolean,
	nowYear: number,
	death?: number
): string | undefined {
	if (scan) return 'A scan, waiting to be made readable';
	const y = year && /^\d{4}$/.test(year) ? Number(year) : undefined;
	if (y !== undefined && death !== undefined && y > death) return undefined;
	if (y === undefined || y + 96 <= nowYear) return 'No free edition found yet';
	if (y <= 1977) return `Free in the US by ${y + 96}`;
	return 'Still in copyright';
}

const same = (list: string[] | undefined) => {
	const set = new Set(list?.map((s) => s.toLowerCase()));
	return (s: string) => set.has(s.toLowerCase());
};

const TIE_ORDER = ['coauthor', 'teacher', 'student', 'influencedBy', 'influenced'];

/**
 * The public library's stored writer, made into what the page shows (amendment 3, FR-034; owner:
 * "age isn't the important factor, it is not a list of contemporaries"). Related writers are
 * direct ties first (wrote a work together, teacher or student, influence either way), in the
 * library or beyond it; a shared movement only fills the library places left, writers with the
 * most books here first. Pinned writers lead; hidden ones go. Then every work gets its reason
 * (the page shows reasons only for works not in the library).
 */
export function showcaseEntry(
	stored: StoredWriter,
	library: Map<string, { authorId: string; books: number }>,
	nowYear: number,
	review: WriterReview = {}
): AuthorDetails {
	const { relatedFound = [], bibliography, places, lifeDates, death, ...rest } = stored;
	const hiddenRelated = same(review.related);
	const hiddenPlace = same(review.places);
	const hiddenWork = same(review.works);
	const pins = (review.pin ?? []).map((p) => p.toLowerCase());
	const pinRank = (name: string) => {
		const i = pins.indexOf(name.toLowerCase());
		return i < 0 ? pins.length : i;
	};
	const shown = relatedFound
		.filter((r) => !hiddenRelated(r.name))
		.map((r) => ({ r, lib: library.get(r.item) }))
		.filter(({ r, lib }) => lib || (r.how !== 'movement' && r.article));
	const rank = ({ r, lib }: (typeof shown)[number]) =>
		r.how === 'movement'
			? [pinRank(r.name), 1, -(lib?.books ?? 0)]
			: [pinRank(r.name), 0, TIE_ORDER.indexOf(r.how)];
	shown.sort((a, b) => {
		const [x, y] = [rank(a), rank(b)];
		return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || a.r.name.localeCompare(b.r.name);
	});
	const here: NonNullable<AuthorDetails['related']> = [];
	const beyond: NonNullable<AuthorDetails['related']> = [];
	for (const { r, lib } of shown) {
		if (lib) here.push({ name: r.name, authorId: lib.authorId, note: r.note });
		else
			beyond.push({
				name: r.name,
				href: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.article!)}`,
				note: r.note
			});
	}
	const related = [...here.slice(0, RELATED_HERE), ...beyond.slice(0, RELATED_BEYOND)];
	const shownPlaces = places?.filter((p) => !hiddenPlace(p.place));
	const life = review.description ? lifeDates?.split(' · ')[0] : lifeDates;
	return {
		...rest,
		...(life ? { lifeDates: life } : {}),
		...(shownPlaces?.length ? { places: shownPlaces } : {}),
		...(related.length ? { related } : {}),
		bibliography: bibliography
			.filter((w) => !hiddenWork(w.title))
			.map(({ scan, ...w }) => {
				const reason = notHereReason(w.year, Boolean(scan), nowYear, death);
				return reason ? { ...w, reason } : w;
			})
	};
}

export async function buildDocument(
	db: D1Database,
	now: number,
	opts: { showcase?: ShowcaseBuild } = {}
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
	const library = new Map<string, { authorId: string; books: number }>();
	const names = new Map<string, string>();
	if (opts.showcase) {
		const people = await db
			.prepare(
				`SELECT json_extract(x.value, '$.id') AS author_id, MIN(json_extract(x.value, '$.name')) AS name,
					COUNT(*) AS books
				FROM book, json_each(book.metadata, '$.authors') x GROUP BY author_id`
			)
			.all<{ author_id: string; name: string; books: number }>();
		const books = new Map(people.results.map((p) => [p.author_id, p.books]));
		for (const p of people.results) names.set(p.author_id, p.name);
		const items = await db
			.prepare(
				`SELECT author_id, wikidata FROM author_detail
				WHERE state = 'matched' AND wikidata IS NOT NULL ORDER BY author_id`
			)
			.all<{ author_id: string; wikidata: string }>();
		for (const r of items.results)
			library.set(r.wikidata, { authorId: r.author_id, books: books.get(r.author_id) ?? 0 });
	}
	const nowYear = new Date(now).getUTCFullYear();
	for (const r of authors.results) {
		const parsed = JSON.parse(r.details) as AuthorDetails | StoredWriter;
		const details = opts.showcase
			? showcaseEntry(
					parsed as StoredWriter,
					library,
					nowYear,
					opts.showcase.reviews?.[names.get(r.author_id) ?? '']
				)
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
	opts: { showcase?: ShowcaseBuild } = {}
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
