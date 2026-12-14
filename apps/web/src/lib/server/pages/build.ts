/**
 * Which page an address is, and its text (spec 016 contracts/pages.md). Kept apart from the Worker
 * so it can be tested against a local D1.
 */
import { shelfSlug } from '@longshelf/shared/library';
import { render } from 'svelte/server';
import AboutText from '#lib/page-text/AboutText.svelte';
import EReaderText from '#lib/page-text/EReaderText.svelte';
import TakedownText from '#lib/page-text/TakedownText.svelte';
import { NAMED_WRITERS } from '#lib/library/named-writers.ts';
import type { LibraryInfo } from '#lib/library/info.ts';
import { findAddress } from './addresses.ts';
import {
	bookById,
	bookDates,
	booksByWriter,
	booksOnShelf,
	figures,
	shelves,
	writerDetails,
	type Kind
} from './queries.ts';
import {
	bookPage,
	esc,
	homePage,
	shelfPage,
	shelfPath,
	shorten,
	writerPage,
	writerPath,
	type Addresses,
	type Page
} from './text.ts';

export interface Context {
	db: D1Database;
	info: LibraryInfo;
	/** Where the library lives, for full addresses. */
	origin: string;
	addresses: Addresses;
}

/** What to answer: a page, another address, or nothing here. `null` means not one of ours. */
export type Answer = { page: Page } | { redirect: string } | 'missing' | null;

const decode = (s: string) => {
	try {
		return decodeURIComponent(s);
	} catch {
		return null;
	}
};

/** The addresses the server adds text to; anything else is served as before. */
export const isOurs = (path: string): boolean =>
	['/', '/about', '/takedown', '/opds-feed'].includes(path) ||
	/^\/(book|library\/authors|library\/shelf\/[^/]+)\/[^/]+$/.test(path);

export async function pageAt(path: string, c: Context): Promise<Answer> {
	if (path === '/') {
		const [collections, genres, f] = await Promise.all([
			shelves(c.db, 'collection'),
			shelves(c.db, 'genre'),
			figures(c.db)
		]);
		const writers = [...c.addresses.values()].sort((x, y) => x.name.localeCompare(y.name, 'en'));
		return { page: homePage(c.info, collections, genres, writers, f.books) };
	}
	if (path === '/about') {
		const named = new Set<string>(NAMED_WRITERS);
		const addresses = Object.fromEntries(
			[...c.addresses.values()].filter((w) => named.has(w.name)).map((w) => [w.name, w.slug])
		);
		const { books, languages } = await figures(c.db);
		return {
			page: {
				title: 'About',
				summary: shorten(
					`About ${c.info.name}: what’s here, why it’s free, where the books come from, and your privacy.`
				),
				path,
				body: render(AboutText, {
					props: { name: c.info.name, books, writers: c.addresses.size, languages, addresses }
				}).body
			}
		};
	}
	if (path === '/takedown') {
		if (!c.info.takedown) return 'missing';
		return {
			page: {
				title: 'Takedown',
				summary:
					'If you hold the rights to a book here, or think one shouldn’t be here, this is how to ask.',
				path,
				body: render(TakedownText, { props: { takedown: c.info.takedown } }).body
			}
		};
	}
	if (path === '/opds-feed')
		return {
			page: {
				title: 'Read on your e-reader',
				summary:
					'Take one book at a time as an EPUB, or browse the whole library from a reading app with its OPDS feed.',
				path,
				body: render(EReaderText, { props: { feed: `${c.origin}/opds` } }).body
			}
		};

	const [, section, ...rest] = path.split('/');
	const last = decode(rest.at(-1) ?? '');
	if (last === null) return 'missing';
	if (section === 'book') {
		const found = await bookById(c.db, last);
		if (!found) return 'missing';
		const named = (kind: Kind, names: string[]) =>
			[...new Set(names)].map((name) => ({ kind, name, slug: shelfSlug(name) || name, count: 0 }));
		const { book } = found;
		return {
			page: bookPage(
				found,
				[
					...named('genre', book.genres ?? []),
					...named('collection', [
						...(book.collections ?? []),
						...(book.collection ? [book.collection] : [])
					])
				],
				c.addresses
			)
		};
	}
	if (rest[0] === 'authors') {
		const address = await findAddress(c.db, last);
		if (!address) return 'missing';
		const books = await booksByWriter(c.db, address.id);
		const writer = c.addresses.get(address.id);
		if (!books.length || !writer) return 'missing';
		if (address.slug !== last) return { redirect: writerPath(address.slug) };
		return { page: writerPage(writer, await writerDetails(c.db, address.id), books, c.addresses) };
	}
	const kind = rest[1];
	if (kind !== 'genre' && kind !== 'collection') return 'missing';
	const shelf = (await shelves(c.db, kind)).find((s) => s.slug === last);
	return shelf ? { page: shelfPage(shelf, await booksOnShelf(c.db, shelf)) } : 'missing';
}

/** Every listed page once (research R6). Only books carry a date, the one true one we hold. */
export async function sitemap(c: Context): Promise<string> {
	const [books, genres, collections] = await Promise.all([
		bookDates(c.db),
		shelves(c.db, 'genre'),
		shelves(c.db, 'collection')
	]);
	const url = (path: string, day?: string) =>
		`<url><loc>${esc(c.origin + path)}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}</url>\n`;
	return (
		'<?xml version="1.0" encoding="UTF-8"?>\n' +
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
		['/', '/about', '/opds-feed', ...(c.info.takedown ? ['/takedown'] : [])]
			.map((path) => url(path))
			.join('') +
		[...c.addresses.values()].map((w) => url(writerPath(w.slug))).join('') +
		[...collections, ...genres].map((s) => url(shelfPath(s))).join('') +
		books.map((b) => url(`/book/${encodeURIComponent(b.id)}`, b.day)).join('') +
		'</urlset>\n'
	);
}
