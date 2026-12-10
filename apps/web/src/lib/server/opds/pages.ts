/**
 * Every feed page (spec 009 contracts/opds.md), as functions of a context, so they can be tested
 * against a local D1 without the Worker runtime. Each returns the document, or null for "not
 * found". `feed.ts` adds headers, caching and the public-only rule.
 */
import type { LibraryInfo } from '#lib/library/info.ts';
import {
	authorBooks,
	authorName,
	authors,
	booksByIds,
	collectionBooks,
	collections,
	genreBooks,
	genres,
	newest,
	type BookPage,
	type Catalogue,
	type ShelfRow
} from './queries.ts';
import { searchIds } from './search.ts';
import { bookEntry, esc, feed, navEntry, PAGE_SIZE, type FeedParts } from './xml.ts';

export interface FeedContext {
	db: D1Database;
	info: LibraryInfo;
	catalogue: Catalogue;
	url: URL;
	/** This page's path and query, as the feed's `self` and `id`. */
	path: string;
}

/** Thrown by a page to answer with plain text. */
export class FeedError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

/** `?page=`: missing is 1; anything but a positive whole number is a 400. */
export function pageParam(url: URL): number {
	const raw = url.searchParams.get('page');
	if (raw === null) return 1;
	if (!/^[1-9]\d{0,5}$/.test(raw))
		throw new FeedError(400, 'The page must be a positive whole number.');
	return Number(raw);
}

const books = (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'book' : 'books'}`;

function common(c: FeedContext): Pick<FeedParts, 'library' | 'updated' | 'path'> {
	return { library: c.info.name, updated: c.catalogue.updated, path: c.path };
}

function bookFeed(
	c: FeedContext,
	title: string,
	base: string,
	page: number,
	list: BookPage,
	up?: string
) {
	return feed({
		...common(c),
		kind: 'acquisition',
		title,
		up,
		paging: { page, total: list.total, base },
		entries: list.books.map((b) => bookEntry(c.info.name, b))
	});
}

/** `/opds`: the start, with only the sections the library has (FR-004). */
export async function startPage(c: FeedContext): Promise<string> {
	const [first, writers, g, col] = await Promise.all([
		newest(c.db, 1),
		authors(c.db, 1),
		genres(c.db),
		collections(c.db)
	]);
	const u = c.catalogue.updated;
	const name = c.info.name;
	const entries = [
		...(first.total
			? [
					navEntry({
						library: name,
						href: '/opds/new',
						title: 'Newest',
						content: books(first.total),
						updated: u
					})
				]
			: []),
		...(writers.total
			? [
					navEntry({
						library: name,
						href: '/opds/authors',
						title: 'Authors',
						content: `${writers.total.toLocaleString('en')} writers`,
						updated: u,
						kind: 'navigation'
					})
				]
			: []),
		...(g.length
			? [
					navEntry({
						library: name,
						href: '/opds/genres',
						title: 'Genres',
						content: `${g.length} genres`,
						updated: u,
						kind: 'navigation'
					})
				]
			: []),
		...(col.length
			? [
					navEntry({
						library: name,
						href: '/opds/collections',
						title: 'Collections',
						content: `${col.length} collections`,
						updated: u,
						kind: 'navigation'
					})
				]
			: [])
	];
	return feed({
		...common(c),
		kind: 'navigation',
		title: name,
		subtitle: c.info.tagline || undefined,
		entries
	});
}

/** `/opds/new`: newest added first. */
export async function newPage(c: FeedContext): Promise<string> {
	const page = pageParam(c.url);
	return bookFeed(c, 'Newest', '/opds/new', page, await newest(c.db, page), '/opds');
}

/** `/opds/authors`: writers by sort name, a page at a time. */
export async function authorsPage(c: FeedContext): Promise<string> {
	const page = pageParam(c.url);
	const list = await authors(c.db, page);
	return feed({
		...common(c),
		kind: 'navigation',
		title: 'Authors',
		up: '/opds',
		paging: { page, total: list.total, base: '/opds/authors' },
		entries: list.authors.map((a) =>
			navEntry({
				library: c.info.name,
				href: `/opds/authors/${encodeURIComponent(a.id)}`,
				title: a.name,
				content: books(a.count),
				updated: c.catalogue.updated
			})
		)
	});
}

/** `/opds/authors/{id}`: one writer's books by title; null for a writer not here. */
export async function authorPage(c: FeedContext, id: string): Promise<string | null> {
	const name = await authorName(c.db, id);
	if (!name) return null;
	const page = pageParam(c.url);
	const base = `/opds/authors/${encodeURIComponent(id)}`;
	return bookFeed(c, name, base, page, await authorBooks(c.db, id, page), '/opds/authors');
}

function shelvesPage(
	c: FeedContext,
	kind: 'genres' | 'collections',
	title: string,
	rows: ShelfRow[]
) {
	return feed({
		...common(c),
		kind: 'navigation',
		title,
		up: '/opds',
		entries: rows.map((r) =>
			navEntry({
				library: c.info.name,
				href: `/opds/${kind}/${encodeURIComponent(r.slug)}`,
				title: r.name,
				content: books(r.count),
				updated: c.catalogue.updated
			})
		)
	});
}

export const genresPage = async (c: FeedContext) =>
	shelvesPage(c, 'genres', 'Genres', await genres(c.db));
export const collectionsPage = async (c: FeedContext) =>
	shelvesPage(c, 'collections', 'Collections', await collections(c.db));

/** `/opds/genres/{slug}` and `/opds/collections/{slug}`; null for a shelf not here. */
export async function shelfPage(
	c: FeedContext,
	kind: 'genres' | 'collections',
	slug: string
): Promise<string | null> {
	const rows = kind === 'genres' ? await genres(c.db) : await collections(c.db);
	const shelf = rows.find((r) => r.slug === slug);
	if (!shelf) return null;
	const page = pageParam(c.url);
	const list =
		kind === 'genres'
			? await genreBooks(c.db, shelf.name, page)
			: await collectionBooks(c.db, shelf.name, page);
	return bookFeed(
		c,
		shelf.name,
		`/opds/${kind}/${encodeURIComponent(slug)}`,
		page,
		list,
		`/opds/${kind}`
	);
}

/** `/opds/search?q=`: the site's search (FR-006, research R3); an empty query is an empty feed. */
export async function searchPage(c: FeedContext): Promise<string> {
	const q = (c.url.searchParams.get('q') ?? '').trim();
	const page = pageParam(c.url);
	const ids = q ? await searchIds(c.db, c.catalogue.sha256, q) : [];
	const start = (page - 1) * PAGE_SIZE;
	const list: BookPage = {
		total: ids.length,
		books: await booksByIds(c.db, ids.slice(start, start + PAGE_SIZE))
	};
	const title = q ? `Search: ${q}` : 'Search';
	return bookFeed(c, title, `/opds/search?q=${encodeURIComponent(q)}`, page, list, '/opds');
}

/** `/opds/opensearch.xml`: lets reading apps show their own search box. */
export function openSearch(info: LibraryInfo): string {
	const short = info.name.slice(0, 16);
	return (
		'<?xml version="1.0" encoding="utf-8"?>\n' +
		'<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">' +
		`<ShortName>${esc(short)}</ShortName>` +
		`<Description>${esc(`Search ${info.name}`)}</Description>` +
		'<InputEncoding>UTF-8</InputEncoding><OutputEncoding>UTF-8</OutputEncoding>' +
		'<Url type="application/atom+xml;profile=opds-catalog;kind=acquisition" template="/opds/search?q={searchTerms}"/>' +
		'</OpenSearchDescription>'
	);
}
