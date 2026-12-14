/**
 * The D1 reads behind each page's text (spec 016 research R2, measured in docs/PLAN.md): only the
 * rows a page shows, never the whole catalogue. Unlike the feed, a book without a file still has a
 * page. Bound parameters only.
 */
import { bookSortKey, shelfSlug, type AuthorRef, type Book } from '@longshelf/shared/library';
import type { AuthorDetails } from '@longshelf/shared/details';

export type Kind = 'genre' | 'collection';

/** A book in a list: what its link needs. */
export interface ListedBook {
	id: string;
	title: string;
	authors: AuthorRef[];
}

export interface Shelf {
	kind: Kind;
	slug: string;
	name: string;
	count: number;
}

/** The catalogue's and the writers' details' versions: pages are kept per pair. */
export async function versions(
	db: D1Database
): Promise<{ catalogue: string; details: string } | null> {
	const row = await db
		.prepare(
			`SELECT c.sha256 AS catalogue,
				(SELECT details_sha256 FROM lookup_state WHERE id = 1 AND enabled = 1) AS details
			 FROM catalog c WHERE c.id = 1`
		)
		.first<{ catalogue: string; details: string | null }>();
	return row && { catalogue: row.catalogue, details: row.details ?? '' };
}

export async function bookById(
	db: D1Database,
	id: string
): Promise<{ book: Book; epub: string | null } | null> {
	const row = await db
		.prepare(
			`SELECT b.metadata, (SELECT f.sha256 FROM book_file f WHERE f.book_id = b.id AND f.format = 'EPUB') AS epub
			 FROM book b WHERE b.id = ? AND b.is_news = 0`
		)
		.bind(id)
		.first<{ metadata: string; epub: string | null }>();
	return row && { book: JSON.parse(row.metadata) as Book, epub: row.epub };
}

type Light = { id: string; title: string; sort: string | null; authors: string };

/** Books matching a condition, by title as the site sorts them. */
async function booksWhere(db: D1Database, match: string, param: string): Promise<ListedBook[]> {
	const { results } = await db
		.prepare(
			`SELECT b.id, json_extract(b.metadata, '$.title') AS title, json_extract(b.metadata, '$.sort') AS sort,
				json_extract(b.metadata, '$.authors') AS authors
			 FROM book b WHERE b.is_news = 0 AND ${match}`
		)
		.bind(param)
		.all<Light>();
	return results
		.map((r) => ({
			key: bookSortKey({ title: r.title, sort: r.sort ?? undefined }),
			book: { id: r.id, title: r.title, authors: JSON.parse(r.authors) as AuthorRef[] }
		}))
		.sort((a, b) => a.key.localeCompare(b.key) || a.book.id.localeCompare(b.book.id))
		.map((r) => r.book);
}

export const booksByWriter = (db: D1Database, id: string) =>
	booksWhere(
		db,
		`EXISTS (SELECT 1 FROM json_each(b.metadata, '$.authors') a WHERE json_extract(a.value, '$.id') = ?)`,
		id
	);

/**
 * A writer's details as published, after the owner's corrections. Never `details`, which still
 * holds what the owner took out (research R2).
 */
export async function writerDetails(db: D1Database, id: string): Promise<AuthorDetails | null> {
	const row = await db
		.prepare('SELECT published FROM author_detail WHERE author_id = ?')
		.bind(id)
		.first<{ published: string | null }>();
	return row?.published ? (JSON.parse(row.published) as AuthorDetails) : null;
}

/** Every genre or collection, named and counted as the site's shelves are (first spelling wins). */
export async function shelves(db: D1Database, kind: Kind): Promise<Shelf[]> {
	const { results } = await db
		.prepare(
			kind === 'genre'
				? `SELECT b.id, g.value AS name FROM book b, json_each(b.metadata, '$.genres') g
				   WHERE b.is_news = 0`
				: `SELECT b.id, json_extract(b.metadata, '$.collection') AS name FROM book b
				   WHERE b.is_news = 0 AND json_extract(b.metadata, '$.collection') IS NOT NULL
				   UNION ALL
				   SELECT b.id, c.value AS name FROM book b, json_each(b.metadata, '$.collections') c
				   WHERE b.is_news = 0`
		)
		.all<{ id: string; name: string }>();
	const found = new Map<string, { name: string; ids: Set<string> }>();
	for (const r of results) {
		const slug = shelfSlug(r.name) || r.name;
		const s = found.get(slug) ?? { name: r.name, ids: new Set<string>() };
		s.ids.add(r.id);
		found.set(slug, s);
	}
	return [...found]
		.map(([slug, s]) => ({ kind, slug, name: s.name, count: s.ids.size }))
		.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const booksOnShelf = (db: D1Database, shelf: Shelf) =>
	shelf.kind === 'genre'
		? booksWhere(
				db,
				`EXISTS (SELECT 1 FROM json_each(b.metadata, '$.genres') g WHERE g.value = ?)`,
				shelf.name
			)
		: booksWhere(
				db,
				`(json_extract(b.metadata, '$.collection') = ?1
				  OR EXISTS (SELECT 1 FROM json_each(b.metadata, '$.collections') c WHERE c.value = ?1))`,
				shelf.name
			);

/** The About page's figures. */
export async function figures(db: D1Database): Promise<{ books: number; languages: number }> {
	const row = await db
		.prepare(
			`SELECT count(*) AS books,
				count(DISTINCT CASE WHEN json_extract(metadata, '$.language') NOT IN ('', 'und')
					THEN json_extract(metadata, '$.language') END) AS languages
			 FROM book WHERE is_news = 0`
		)
		.first<{ books: number; languages: number }>();
	return row ?? { books: 0, languages: 0 };
}

/** Every book's id and the day its record last changed, for the sitemap. */
export async function bookDates(db: D1Database): Promise<{ id: string; day: string }[]> {
	const { results } = await db
		.prepare('SELECT id, substr(updated_at, 1, 10) AS day FROM book WHERE is_news = 0 ORDER BY id')
		.all<{ id: string; day: string }>();
	return results;
}
