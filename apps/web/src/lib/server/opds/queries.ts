/**
 * The feed's D1 reads (spec 009 data-model.md, research R1). Each page reads only the rows it
 * shows; lists over every book are counted by SQLite's JSON functions in D1, never by parsing the
 * whole catalogue in the Worker. Books without a stored file are in no feed. AI genre suggestions
 * are never read. Bound parameters only.
 */
import { bookSortKey, shelfSlug, type Book } from '@longshelf/shared/library';
import { PAGE_SIZE, type FeedBook, type FeedFile } from './xml.ts';

/** A book a feed may show: not a periodical, and with at least one stored file. */
const LISTED = `b.is_news = 0 AND EXISTS (SELECT 1 FROM book_file f WHERE f.book_id = b.id)`;

export interface Catalogue {
	sha256: string;
	updated: string;
}

/** The current catalogue's SHA and time, or null before the first upload. */
export async function catalogue(db: D1Database): Promise<Catalogue | null> {
	const row = await db
		.prepare('SELECT sha256, committed_at FROM catalog WHERE id = 1')
		.first<{ sha256: string; committed_at: string }>();
	return row ? { sha256: row.sha256, updated: row.committed_at } : null;
}

const offset = (page: number) => (page - 1) * PAGE_SIZE;

type Row = { metadata: string; cover_sha256: string | null; updated_at: string; files: string };

const ROW_COLUMNS = `b.metadata, b.cover_sha256, b.updated_at,
	(SELECT json_group_array(json_object('format', f.format, 'sha256', f.sha256, 'size', f.size))
	 FROM book_file f WHERE f.book_id = b.id ORDER BY f.format) AS files`;

const toFeedBook = (r: Row): FeedBook => ({
	book: JSON.parse(r.metadata) as Book,
	files: (JSON.parse(r.files) as FeedFile[]).sort((a, b) => a.format.localeCompare(b.format)),
	cover: r.cover_sha256,
	updated: r.updated_at
});

/** Full rows for these ids, in the order given. */
export async function booksByIds(db: D1Database, ids: string[]): Promise<FeedBook[]> {
	if (!ids.length) return [];
	const { results } = await db
		.prepare(
			`SELECT b.id, ${ROW_COLUMNS} FROM book b
			 WHERE ${LISTED} AND b.id IN (${ids.map(() => '?').join(',')})`
		)
		.bind(...ids)
		.all<Row & { id: string }>();
	const byId = new Map(results.map((r) => [r.id, toFeedBook(r)]));
	return ids.flatMap((id) => byId.get(id) ?? []);
}

export interface BookPage {
	total: number;
	books: FeedBook[];
}

/** Newest added first (`/opds/new`). */
export async function newest(db: D1Database, page: number): Promise<BookPage> {
	const [count, rows] = await db.batch([
		db.prepare(`SELECT count(*) AS n FROM book b WHERE ${LISTED}`),
		db
			.prepare(
				`SELECT ${ROW_COLUMNS} FROM book b WHERE ${LISTED}
				 ORDER BY json_extract(b.metadata, '$.addedAt') DESC, b.id LIMIT ? OFFSET ?`
			)
			.bind(PAGE_SIZE, offset(page))
	]);
	return {
		total: (count.results[0] as { n: number }).n,
		books: (rows.results as Row[]).map(toFeedBook)
	};
}

type Light = { id: string; title: string; sort: string | null };

/**
 * A shelf's books by title, sorted as the site sorts them (`bookSortKey`): the matching ids and
 * titles are read light, sorted here, and only this page's rows are read in full. Shelves are small
 * (the largest is one writer's 161 books).
 */
async function byTitle(
	db: D1Database,
	match: string,
	param: string,
	page: number
): Promise<BookPage> {
	const { results } = await db
		.prepare(
			`SELECT b.id, json_extract(b.metadata, '$.title') AS title, json_extract(b.metadata, '$.sort') AS sort
			 FROM book b WHERE ${LISTED} AND ${match}`
		)
		.bind(param)
		.all<Light>();
	const ids = results
		.map((r) => ({ id: r.id, key: bookSortKey({ title: r.title, sort: r.sort ?? undefined }) }))
		.sort((a, b) => a.key.localeCompare(b.key) || a.id.localeCompare(b.id))
		.map((r) => r.id);
	return {
		total: ids.length,
		books: await booksByIds(db, ids.slice(offset(page), offset(page) + PAGE_SIZE))
	};
}

export const authorBooks = (db: D1Database, authorId: string, page: number) =>
	byTitle(
		db,
		`EXISTS (SELECT 1 FROM json_each(b.metadata, '$.authors') a WHERE json_extract(a.value, '$.id') = ?)`,
		authorId,
		page
	);

export const genreBooks = (db: D1Database, name: string, page: number) =>
	byTitle(
		db,
		`EXISTS (SELECT 1 FROM json_each(b.metadata, '$.genres') g WHERE g.value = ?)`,
		name,
		page
	);

export const collectionBooks = (db: D1Database, name: string, page: number) =>
	byTitle(
		db,
		`(json_extract(b.metadata, '$.collection') = ?1
		  OR EXISTS (SELECT 1 FROM json_each(b.metadata, '$.collections') c WHERE c.value = ?1))`,
		name,
		page
	);

export interface AuthorRow {
	id: string;
	name: string;
	count: number;
}

/** Writers by sort name with their book counts, a page at a time; `total` counts every writer. */
export async function authors(
	db: D1Database,
	page: number
): Promise<{ total: number; authors: AuthorRow[] }> {
	const grouped = `SELECT json_extract(a.value, '$.id') AS aid, json_extract(a.value, '$.name') AS name,
		json_extract(a.value, '$.sort') AS sort, count(DISTINCT b.id) AS n
		FROM book b, json_each(b.metadata, '$.authors') a WHERE ${LISTED} GROUP BY aid`;
	const [count, rows] = await db.batch([
		db.prepare(`SELECT count(*) AS n FROM (${grouped})`),
		db
			.prepare(`${grouped} ORDER BY lower(sort), aid LIMIT ? OFFSET ?`)
			.bind(PAGE_SIZE, offset(page))
	]);
	return {
		total: (count.results[0] as { n: number }).n,
		authors: (rows.results as { aid: string; name: string; n: number }[]).map((r) => ({
			id: String(r.aid),
			name: r.name,
			count: r.n
		}))
	};
}

/** One writer's name, or null when no listed book has them. */
export async function authorName(db: D1Database, id: string): Promise<string | null> {
	const row = await db
		.prepare(
			`SELECT json_extract(a.value, '$.name') AS name FROM book b, json_each(b.metadata, '$.authors') a
			 WHERE ${LISTED} AND json_extract(a.value, '$.id') = ? LIMIT 1`
		)
		.bind(id)
		.first<{ name: string }>();
	return row?.name ?? null;
}

export interface ShelfRow {
	slug: string;
	name: string;
	count: number;
}

/** Group names by slug as the site's shelves do (the first spelling wins), sorted by name. */
function bySlug(rows: { id: string; name: string }[]): ShelfRow[] {
	const shelves = new Map<string, { name: string; ids: Set<string> }>();
	for (const r of rows) {
		const slug = shelfSlug(r.name) || r.name;
		const s = shelves.get(slug) ?? { name: r.name, ids: new Set<string>() };
		s.ids.add(r.id);
		shelves.set(slug, s);
	}
	return [...shelves]
		.map(([slug, s]) => ({ slug, name: s.name, count: s.ids.size }))
		.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

/** The library's Calibre genres with counts. */
export async function genres(db: D1Database): Promise<ShelfRow[]> {
	const { results } = await db
		.prepare(
			`SELECT b.id, g.value AS name FROM book b, json_each(b.metadata, '$.genres') g WHERE ${LISTED}`
		)
		.all<{ id: string; name: string }>();
	return bySlug(results);
}

/** The library's collections (both Calibre columns) with counts. */
export async function collections(db: D1Database): Promise<ShelfRow[]> {
	const { results } = await db
		.prepare(
			`SELECT b.id, json_extract(b.metadata, '$.collection') AS name FROM book b
			 WHERE ${LISTED} AND json_extract(b.metadata, '$.collection') IS NOT NULL
			 UNION ALL
			 SELECT b.id, c.value AS name FROM book b, json_each(b.metadata, '$.collections') c WHERE ${LISTED}`
		)
		.all<{ id: string; name: string }>();
	return bySlug(results);
}

/** The slim rows the search index is built from (research R3): no descriptions. */
export async function searchRows(db: D1Database): Promise<Book[]> {
	const { results } = await db
		.prepare(
			`SELECT b.id, json_extract(b.metadata, '$.title') AS title, json_extract(b.metadata, '$.subtitle') AS subtitle,
			 json_extract(b.metadata, '$.authors') AS authors, json_extract(b.metadata, '$.tags') AS tags
			 FROM book b WHERE ${LISTED}`
		)
		.all<{
			id: string;
			title: string;
			subtitle: string | null;
			authors: string;
			tags: string | null;
		}>();
	return results.map(
		(r) =>
			({
				id: r.id,
				title: r.title,
				...(r.subtitle ? { subtitle: r.subtitle } : {}),
				authors: JSON.parse(r.authors),
				tags: JSON.parse(r.tags ?? '[]')
			}) as Book
	);
}
