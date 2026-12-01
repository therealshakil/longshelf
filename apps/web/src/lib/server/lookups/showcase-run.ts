/**
 * One scheduled run of the public library's lookups (spec 008 amendment 2, FR-025, A2-3).
 * Spec 007's run works book by book through Open Library, from ISBNs; the public library's books
 * have none, and its writers come from a reviewed list instead (FR-026). So this run works writer
 * by writer: each Calibre author whose exact name is in the list is fetched by Wikidata item,
 * about 5 requests a writer (A2-4). It shares spec 007's tables, request rules and document.
 */
import type { AuthorDetails } from '@longshelf/shared/details';
import { budgetLeft, BudgetSpent, RUN_BUDGET, SourceResting, type LookupCtx } from './http.ts';
import { publish, removeAll, type WriterReview } from './publish.ts';
import { REFRESH_HIT_MS } from './queue.ts';
import { scanKey, type ShowcaseWriters } from './showcase-writers.ts';
import { factsByItem, lifeDates, relatedByItem, type WdRelated } from './wikidata.ts';
import { fetchPhoto, intro, isFreeLicence, licence } from './wikipedia.ts';
import { RUN_MS, type RunEnv } from './run.ts';

/** Facts, related, introduction, then licence and photo when there's a portrait. */
export const PER_WRITER = 5;
/** A writer whose lookup failed is tried again after a day. */
const RETRY_MS = 86_400_000;

/**
 * What the run stores per writer in `author_detail.details`: the page's fields, plus what can
 * only be settled when the document is built (A2-5): which related writers are in the library,
 * and each work's reason, which moves with the calendar.
 */
export interface StoredWriter extends AuthorDetails {
	relatedFound?: (Pick<WdRelated, 'item' | 'name' | 'article' | 'how'> & { note?: string })[];
	/** Works with `scan` set match a cleared HathiTrust scan. */
	bibliography: { title: string; year?: string; scan?: true }[];
	/** From Wikidata: a work dated after it gets no reason (amendment 3, FR-035). */
	death?: number;
}

/** What links a related writer to this one, in plain words. `them` is this writer's surname. */
export function tieNote(r: Pick<WdRelated, 'how' | 'movement' | 'work'>, them: string) {
	switch (r.how) {
		case 'coauthor':
			return r.work ? `Wrote ${r.work} with ${them}` : `Wrote with ${them}`;
		case 'teacher':
			return `Taught ${them}`;
		case 'student':
			return `Studied with ${them}`;
		case 'influenced':
			return `Influenced by ${them}`;
		case 'influencedBy':
			return `An influence on ${them}`;
		default:
			return r.movement;
	}
}

interface Due {
	id: string;
	name: string;
	qid: string;
}

const iso = (ms: number) => new Date(ms).toISOString();

/** "Alexandre Dumas (père)" → "Dumas", for "Influenced by Dumas". */
export const surname = (name: string) =>
	name
		.replace(/\s*\(.*\)\s*$/, '')
		.replace(/,?\s+(Sr|Jr)\.?$/i, '')
		.trim()
		.split(/\s+/)
		.at(-1) ?? name;

export async function runShowcaseLookups(
	env: RunEnv & { writers: ShowcaseWriters }
): Promise<{ changed: boolean }> {
	const { db } = env;
	const state = await db
		.prepare('SELECT enabled, paused, last_run_at, details_sha256 FROM lookup_state WHERE id = 1')
		.first<{
			enabled: number;
			paused: string | null;
			last_run_at: string | null;
			details_sha256: string | null;
		}>();
	if (!state?.enabled) return { changed: false };

	const now = env.now ?? Date.now;
	const paused: Record<string, string> = state.paused ? JSON.parse(state.paused) : {};
	const ctx: LookupCtx = {
		db,
		bucket: env.bucket,
		contact: env.contact,
		version: env.version ?? '1',
		fetch: env.fetch ?? ((input, init) => fetch(input, init)),
		now,
		sleep: env.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
		budget: env.budget ?? RUN_BUDGET,
		spent: 0,
		last: {},
		paused: Object.fromEntries(Object.entries(paused).filter(([, u]) => Date.parse(u) > now())),
		log: env.log
	};
	const start = now();
	// The first run of a new year (UTC) rebuilds the page data even when no writer changed, so
	// "Free in the US by <year>" moves on 1 January (spec 008 FR-036).
	const newYear =
		state.details_sha256 !== null &&
		state.last_run_at !== null &&
		new Date(state.last_run_at).getUTCFullYear() < new Date(start).getUTCFullYear();
	// A changed review list (deployed with this Worker) rebuilds the page data on the next run
	// (amendment 3, FR-037). Its fingerprint is kept beside the documents in R2.
	const reviews = Object.fromEntries(
		Object.entries(env.writers).flatMap(([name, w]) => (w.review ? [[name, w.review]] : []))
	) as Record<string, WriterReview>;
	const reviewKey = scanKey(JSON.stringify(reviews));
	const reviewSeen = await (await env.bucket.get(REVIEW_MARKER))?.text();
	let changed = (await forgetGone(db)) || newYear || reviewSeen !== reviewKey;

	const inLibrary = new Set(Object.values(env.writers).map((w) => w.qid));
	for (const writer of await due(db, env.writers, start)) {
		if (now() - start > RUN_MS) break;
		if (!writer.qid) {
			await write(db, writer.id, { state: 'unmatched', now: now() });
			changed = true;
			continue;
		}
		// Start a writer only when all of its requests fit, so none is asked twice.
		if (budgetLeft(ctx) < PER_WRITER) break;
		try {
			const details = await lookUp(ctx, writer, env.writers[writer.name].scans, inLibrary);
			await write(db, writer.id, { state: 'matched', qid: writer.qid, now: now(), ...details });
			changed = true;
		} catch (err) {
			if (err instanceof BudgetSpent) break;
			if (err instanceof SourceResting) continue;
			console.error(`showcase lookup failed for ${writer.id}: ${String(err)}`);
			await retryLater(db, writer, now() - REFRESH_HIT_MS + RETRY_MS);
		}
	}

	await db
		.prepare('UPDATE lookup_state SET last_run_at = ?, paused = ? WHERE id = 1')
		.bind(iso(now()), Object.keys(ctx.paused).length ? JSON.stringify(ctx.paused) : null)
		.run();
	const still = await db
		.prepare('SELECT enabled FROM lookup_state WHERE id = 1')
		.first<{ enabled: number }>();
	if (!still?.enabled) {
		await removeAll(db, env.bucket);
		return { changed: false };
	}
	if (changed) {
		await publish(db, env.bucket, now(), { showcase: { reviews } });
		if (reviewSeen !== reviewKey) await env.bucket.put(REVIEW_MARKER, reviewKey);
	}
	return { changed };
}

/** Where the run notes which review list the current document was built with. */
const REVIEW_MARKER = 'state/review';

/** Authors who have left the library lose their row; spec 007's reconcile does the same. */
async function forgetGone(db: D1Database): Promise<boolean> {
	const res = await db
		.prepare(
			`DELETE FROM author_detail WHERE author_id NOT IN (
				SELECT json_extract(a.value, '$.id') FROM book, json_each(book.metadata, '$.authors') a)`
		)
		.run();
	return (res.meta?.changes ?? 0) > 0;
}

/**
 * Writers to look up now: new to the library, matched to a different item since, or due a
 * refresh. Names not on the list get one `unmatched` row and no requests.
 */
async function due(db: D1Database, writers: ShowcaseWriters, now: number): Promise<Due[]> {
	const { results } = await db
		.prepare(
			`SELECT a.id, a.name, d.state, d.wikidata, d.fetched_at FROM (
				SELECT DISTINCT json_extract(x.value, '$.id') AS id, json_extract(x.value, '$.name') AS name
				FROM book, json_each(book.metadata, '$.authors') x) a
			LEFT JOIN author_detail d ON d.author_id = a.id ORDER BY d.fetched_at IS NOT NULL, d.fetched_at, a.id`
		)
		.all<{
			id: string;
			name: string;
			state: string | null;
			wikidata: string | null;
			fetched_at: string | null;
		}>();
	const out: Due[] = [];
	for (const r of results) {
		const qid = writers[r.name]?.qid ?? '';
		if (r.state && (r.wikidata ?? '') === qid) {
			if (!qid || Date.parse(r.fetched_at!) > now - REFRESH_HIT_MS) continue;
		}
		out.push({ id: r.id, name: r.name, qid });
	}
	return out;
}

async function lookUp(
	ctx: LookupCtx,
	writer: Due,
	scans: string[],
	inLibrary: Set<string>
): Promise<{ details: StoredWriter; photo?: string }> {
	const facts = await factsByItem(ctx, writer.qid);
	const related = await relatedByItem(ctx, writer.qid, inLibrary);
	const page = facts.article ? await intro(ctx, facts.article) : null;

	const scanned = new Set(scans);
	const them = surname(writer.name);
	const details: StoredWriter = {
		lifeDates: lifeDates(facts),
		death: facts.death,
		// A place named after the writer ("Zora Neale Hurston House") is a memorial, not a
		// place that shaped them: left out.
		places: facts.places
			.filter((p) => !p.place.toLowerCase().includes(them.toLowerCase()))
			.map(({ year, label, place }) =>
				year === undefined ? { label, place } : { year: String(year), label, place }
			),
		bibliography: facts.works.map((w) =>
			scanned.has(scanKey(w.title)) ? { ...w, scan: true } : w
		),
		relatedFound: related.map((r) => ({
			item: r.item,
			how: r.how,
			name: r.name,
			article: r.article,
			note: tieNote(r, them)
		})),
		links: [
			...(page ? [{ label: 'Wikipedia', href: page.page }] : []),
			...(facts.ids.loc
				? [
						{
							label: 'Library of Congress',
							href: `https://id.loc.gov/authorities/names/${facts.ids.loc}.html`
						}
					]
				: []),
			{ label: 'Wikidata', href: `https://www.wikidata.org/wiki/${writer.qid}` },
			...(facts.ids.gutenberg
				? [
						{
							label: 'Project Gutenberg',
							href: `https://www.gutenberg.org/ebooks/author/${facts.ids.gutenberg}`
						}
					]
				: []),
			...(facts.ids.snac
				? [{ label: 'SNAC', href: `https://snaccooperative.org/ark:/99166/${facts.ids.snac}` }]
				: [])
		]
	};
	if (!page) return { details };
	details.bio = {
		text: page.text,
		source: page.page,
		article: page.title,
		licence: 'CC BY-SA 4.0'
	};

	const lic = page.file ? await licence(ctx, page.file) : null;
	if (!lic || !isFreeLicence(lic.licence)) return { details };
	const image = await fetchPhoto(ctx, lic.thumb);
	if (!image) return { details };
	const photo = await sha256Hex(image.bytes);
	await ctx.bucket.put(`portrait/${photo}`, image.bytes, {
		httpMetadata: { contentType: image.type },
		sha256: photo
	});
	details.portrait = {
		url: '',
		credit: lic.credit,
		licence: lic.licence,
		source: lic.source,
		alt: `Portrait of ${writer.name}`
	};
	return { details, photo };
}

async function write(
	db: D1Database,
	authorId: string,
	row: {
		state: 'matched' | 'unmatched';
		qid?: string;
		now: number;
		details?: StoredWriter;
		photo?: string;
	}
) {
	await db
		.prepare(
			`INSERT INTO author_detail (author_id, state, via_book_id, ol_author, wikidata, details, photo_sha256, fetched_at)
			VALUES (?, ?, NULL, NULL, ?, ?, ?, ?)
			ON CONFLICT (author_id) DO UPDATE SET state = excluded.state, wikidata = excluded.wikidata,
				details = excluded.details, photo_sha256 = excluded.photo_sha256, fetched_at = excluded.fetched_at`
		)
		.bind(
			authorId,
			row.state,
			row.qid ?? null,
			row.details ? JSON.stringify(row.details) : null,
			row.photo ?? null,
			iso(row.now)
		)
		.run();
}

/**
 * A failed lookup comes round again in a day. Details already shown stay as they are; a writer
 * seen for the first time gets an empty row so the day's wait holds.
 */
async function retryLater(db: D1Database, writer: Due, fetchedAt: number) {
	const kept = await db
		.prepare('UPDATE author_detail SET fetched_at = ? WHERE author_id = ? AND wikidata = ?')
		.bind(iso(fetchedAt), writer.id, writer.qid)
		.run();
	if (!kept.meta?.changes)
		await write(db, writer.id, { state: 'unmatched', qid: writer.qid, now: fetchedAt });
}

async function sha256Hex(bytes: ArrayBuffer) {
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
