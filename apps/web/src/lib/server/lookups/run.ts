/**
 * One scheduled run of the lookups Worker (spec 007 data-model "Life of a lookup").
 * Each book goes through two steps: `work` (Open Library) then `author` (Wikidata, Wikipedia,
 * Commons). A run stops when its request budget is spent or after 4 minutes, and the next run
 * carries on from D1 (FR-007).
 */
import type { AuthorDetails } from '@longshelf/shared/details';
import { budgetLeft, BudgetSpent, RUN_BUDGET, SourceResting, type LookupCtx } from './http.ts';
import { pairAuthor, resolve } from './match.ts';
import { searchByIsbn, searchByTitle } from './openlibrary.ts';
import { publish, removeAll } from './publish.ts';
import {
	markDone,
	markFailed,
	moveTo,
	nextBatch,
	reconcile,
	REFRESH_HIT_MS,
	REFRESH_MISS_MS
} from './queue.ts';
import { byOpenLibraryIds, lifeDates, writerLinks, type WdAuthor } from './wikidata.ts';
import { fetchPhoto, isFreeLicence, licence, summary } from './wikipedia.ts';

export const RUN_MS = 4 * 60_000;
/** Requests one matched author can need after Wikidata: summary, licence, photo. */
const PER_AUTHOR = 3;

export interface RunEnv {
	db: D1Database;
	bucket: R2Bucket;
	contact: string;
	version?: string;
	fetch?: typeof fetch;
	now?: () => number;
	sleep?: (ms: number) => Promise<void>;
	budget?: number;
	log?: string[];
}

interface BookRow {
	isbn?: string;
	title: string;
	authors: { id: string; name: string }[];
}

const iso = (ms: number) => new Date(ms).toISOString();

export async function runLookups(env: RunEnv): Promise<{ changed: boolean }> {
	const { db } = env;
	const state = await db
		.prepare('SELECT enabled, paused FROM lookup_state WHERE id = 1')
		.first<{ enabled: number; paused: string | null }>();
	if (!state?.enabled) return { changed: false };

	const now = env.now ?? Date.now;
	const ctx: LookupCtx = {
		db,
		bucket: env.bucket,
		contact: env.contact,
		version: env.version ?? '1',
		// Wrapped: the Workers runtime refuses fetch called as a method of another object
		// ("Illegal invocation"), which is how sourceFetch calls ctx.fetch.
		fetch: env.fetch ?? ((input, init) => fetch(input, init)),
		now,
		sleep: env.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
		budget: env.budget ?? RUN_BUDGET,
		spent: 0,
		last: {},
		paused: stillResting(state.paused, now()),
		log: env.log
	};
	const start = now();
	await reconcile(db, start);

	let changed = false;
	for (const queued of await nextBatch(db, start, 20)) {
		if (now() - start > RUN_MS || budgetLeft(ctx) < 1) break;
		try {
			if (queued.step === 'work') {
				changed = (await workStep(ctx, queued.book_id)) || changed;
				queued.step = 'author';
			}
			if (queued.step === 'author') changed = (await authorStep(ctx, queued.book_id)) || changed;
		} catch (err) {
			if (err instanceof BudgetSpent) break;
			if (err instanceof SourceResting) continue;
			console.error(`lookup failed for ${queued.book_id}: ${String(err)}`);
			await markFailed(db, queued.book_id, now());
		}
	}

	await db
		.prepare('UPDATE lookup_state SET last_run_at = ?, paused = ? WHERE id = 1')
		.bind(iso(now()), Object.keys(ctx.paused).length ? JSON.stringify(ctx.paused) : null)
		.run();
	// Turned off while this run was working: remove what it wrote too.
	const still = await db
		.prepare('SELECT enabled FROM lookup_state WHERE id = 1')
		.first<{ enabled: number }>();
	if (!still?.enabled) {
		await removeAll(db, env.bucket);
		return { changed: false };
	}
	if (changed) await publish(db, env.bucket, now());
	return { changed };
}

function stillResting(paused: string | null, now: number): LookupCtx['paused'] {
	const all: Record<string, string> = paused ? JSON.parse(paused) : {};
	return Object.fromEntries(Object.entries(all).filter(([, until]) => Date.parse(until) > now));
}

async function bookRow(db: D1Database, bookId: string): Promise<BookRow | null> {
	const row = await db
		.prepare('SELECT metadata FROM book WHERE id = ?')
		.bind(bookId)
		.first<{ metadata: string }>();
	return row ? (JSON.parse(row.metadata) as BookRow) : null;
}

/** Open Library by ISBN, then by title and first author when the ISBN misses (FR-004). */
async function workStep(ctx: LookupCtx, bookId: string): Promise<boolean> {
	const book = await bookRow(ctx.db, bookId);
	if (!book?.isbn) {
		await markDone(ctx.db, bookId);
		return false;
	}
	// A miss needs a second request; start only when both fit, so nothing is asked twice.
	if (budgetLeft(ctx) < 2) throw new BudgetSpent();
	let work = await searchByIsbn(ctx, book.isbn);
	let matchedBy: 'isbn' | 'title' | null = work ? 'isbn' : null;
	const first = book.authors[0];
	if (!work && first) {
		work = await searchByTitle(ctx, book.title, first.name);
		if (work) matchedBy = 'title';
	}
	await ctx.db
		.prepare(
			`INSERT INTO work_detail (book_id, isbn, ol_work, matched_by, first_year, ol_authors, fetched_at)
			VALUES (?, ?, ?, ?, ?, ?, ?)
			ON CONFLICT (book_id) DO UPDATE SET isbn = excluded.isbn, ol_work = excluded.ol_work,
				matched_by = excluded.matched_by, first_year = excluded.first_year,
				ol_authors = excluded.ol_authors, fetched_at = excluded.fetched_at`
		)
		.bind(
			bookId,
			book.isbn,
			work?.work ?? null,
			matchedBy,
			work?.firstYear ?? null,
			work ? JSON.stringify(work.authors) : null,
			iso(ctx.now())
		)
		.run();
	if (work) await moveTo(ctx.db, bookId, 'author');
	else await markDone(ctx.db, bookId);
	return true;
}

interface Candidate {
	key: string;
	viaBook: string;
}

/** The Open Library authors this Calibre author pairs with, across all their looked-up books. */
async function candidates(db: D1Database, author: { id: string; name: string }) {
	const { results } = await db
		.prepare(
			`SELECT w.book_id, w.ol_authors FROM work_detail w JOIN book b ON b.id = w.book_id
			WHERE w.ol_work IS NOT NULL AND EXISTS (
				SELECT 1 FROM json_each(b.metadata, '$.authors') x WHERE json_extract(x.value, '$.id') = ?)
			ORDER BY w.book_id`
		)
		.bind(author.id)
		.all<{ book_id: string; ol_authors: string }>();
	const out = new Map<string, Candidate>();
	for (const r of results) {
		const paired = pairAuthor(
			author.name,
			JSON.parse(r.ol_authors) as { key: string; name: string }[]
		);
		if (paired && !out.has(paired.key))
			out.set(paired.key, { key: paired.key, viaBook: r.book_id });
	}
	return [...out.values()];
}

async function hasPendingWork(db: D1Database, authorId: string) {
	return Boolean(
		await db
			.prepare(
				`SELECT 1 FROM lookup_queue q JOIN book b ON b.id = q.book_id
				WHERE q.step = 'work' AND EXISTS (
					SELECT 1 FROM json_each(b.metadata, '$.authors') x WHERE json_extract(x.value, '$.id') = ?)`
			)
			.bind(authorId)
			.first()
	);
}

interface AuthorRow {
	state: string;
	ol_author: string | null;
	fetched_at: string;
}

function isCurrent(row: AuthorRow | null, keys: string, now: number) {
	if (!row || (row.ol_author ?? '') !== keys) return false;
	const age = now - Date.parse(row.fetched_at);
	return age < (row.state === 'matched' ? REFRESH_HIT_MS : REFRESH_MISS_MS);
}

async function writeAuthor(
	ctx: LookupCtx,
	authorId: string,
	row: {
		state: 'matched' | 'unmatched' | 'conflict';
		keys: string;
		viaBook?: string;
		wikidata?: string;
		details?: AuthorDetails;
		photo?: string;
	}
) {
	await ctx.db
		.prepare(
			`INSERT INTO author_detail (author_id, state, via_book_id, ol_author, wikidata, details, photo_sha256, fetched_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)
			ON CONFLICT (author_id) DO UPDATE SET state = excluded.state, via_book_id = excluded.via_book_id,
				ol_author = excluded.ol_author, wikidata = excluded.wikidata, details = excluded.details,
				photo_sha256 = excluded.photo_sha256, fetched_at = excluded.fetched_at`
		)
		.bind(
			authorId,
			row.state,
			row.viaBook ?? null,
			row.keys || null,
			row.wikidata ?? null,
			row.details ? JSON.stringify(row.details) : null,
			row.photo ?? null,
			iso(ctx.now())
		)
		.run();
}

/**
 * Pairs each of the book's Calibre authors through every looked-up book of theirs, so two
 * books leading to different people make a conflict (FR-004, SC-002).
 */
async function authorStep(ctx: LookupCtx, bookId: string): Promise<boolean> {
	const book = await bookRow(ctx.db, bookId);
	if (!book) {
		await markDone(ctx.db, bookId);
		return false;
	}
	let changed = false;
	const due: { id: string; name: string; found: Candidate[]; keys: string }[] = [];
	for (const author of book.authors) {
		// Wait for the author's other books, so a second person is seen before details show.
		if (await hasPendingWork(ctx.db, author.id)) continue;
		const found = await candidates(ctx.db, author);
		const keys = found
			.map((c) => c.key)
			.sort()
			.join(',');
		const row = await ctx.db
			.prepare('SELECT state, ol_author, fetched_at FROM author_detail WHERE author_id = ?')
			.bind(author.id)
			.first<AuthorRow>();
		if (isCurrent(row, keys, ctx.now())) continue;
		if (!found.length) {
			await writeAuthor(ctx, author.id, { state: 'unmatched', keys });
			changed = true;
		} else due.push({ ...author, found, keys });
	}

	if (due.length) {
		if (budgetLeft(ctx) < 1 + PER_AUTHOR) throw new BudgetSpent();
		const entries = await byOpenLibraryIds(
			ctx,
			due.flatMap((a) => a.found.map((c) => c.key))
		);
		for (const author of due) {
			const leads = author.found.flatMap((c) =>
				(entries.get(c.key) ?? []).map((wd) => ({ wd, viaBook: c.viaBook }))
			);
			const { state, item } = resolve(leads.map((l) => l.wd.item));
			if (state !== 'matched') {
				await writeAuthor(ctx, author.id, { state, keys: author.keys });
				changed = true;
				continue;
			}
			if (budgetLeft(ctx) < PER_AUTHOR) throw new BudgetSpent();
			const lead = leads.find((l) => l.wd.item === item)!;
			const { details, photo } = await authorDetails(ctx, author.name, lead.wd);
			await writeAuthor(ctx, author.id, {
				state,
				keys: author.keys,
				viaBook: lead.viaBook,
				wikidata: item,
				details,
				photo
			});
			changed = true;
		}
	}
	await markDone(ctx.db, bookId);
	return changed;
}

/** Bio and photo from Wikipedia and Commons; dates and works from Wikidata (DR-0005). */
async function authorDetails(
	ctx: LookupCtx,
	name: string,
	wd: WdAuthor
): Promise<{ details: AuthorDetails; photo?: string }> {
	const details: AuthorDetails = {
		lifeDates: lifeDates(wd),
		bibliography: wd.works,
		links: writerLinks(wd)
	};
	const page = wd.article ? await summary(ctx, wd.article) : null;
	if (!page) return { details };
	details.bio = { text: page.extract, source: page.page };
	const lic = page.file ? await licence(ctx, page.file) : null;
	if (!lic || !isFreeLicence(lic.licence)) return { details };
	const image = await fetchPhoto(ctx, lic.thumb);
	if (!image) return { details };
	const photo = await sha256Hex(image.bytes);
	await ctx.bucket.put(`portrait/${photo}`, image.bytes, {
		httpMetadata: { contentType: image.type },
		sha256: photo
	});
	// The url is filled from photo_sha256 when the document is built.
	details.portrait = {
		url: '',
		credit: lic.credit,
		licence: lic.licence,
		source: lic.source,
		alt: `Portrait of ${name}`
	};
	return { details, photo };
}

async function sha256Hex(bytes: ArrayBuffer) {
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
