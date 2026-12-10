/**
 * Test data for the OPDS feed (spec 009 T007): the licence-free sample library seeded into a
 * local D1, with the cases the feed rules name: KEPUB beside EPUB, a book with no file, a book with
 * no cover, a DocSouth source, a Cyrillic name, genres and collections. And `parseFeed`, which
 * parses a document and checks what every feed must have.
 */
import { DOMParser } from '@xmldom/xmldom';
import { expect } from 'vitest';
import type { Book } from '@longshelf/shared/library';
import { createSampleLibrary } from '@longshelf/shared/sample';
import type { FeedContext } from '../../src/lib/server/opds/pages.ts';
import { mirrorEnv } from './mirror-env.ts';

export const ATOM = 'http://www.w3.org/2005/Atom';
export const CATALOGUE_SHA = 'a'.repeat(64);
export const UPDATED = '2026-12-10T09:00:00.000Z';
const sha = (n: number) => n.toString(16).padStart(64, '0');

/** The sample books, with the feed's special cases written in. */
export async function fixtureBooks(): Promise<Book[]> {
	const books = (await createSampleLibrary().allBooks()).slice(0, 60);
	return books.map((b, i): Book => {
		const extra: Partial<Book> = { genres: [i % 2 ? 'Adventure' : 'Classics'] };
		if (i === 0) extra.source = { kind: 'docsouth', id: 'neh/plaatje' };
		if (i === 1)
			extra.authors = [{ id: 'pushkin', name: 'Александр Пушкин', sort: 'Пушкин, Александр' }];
		if (i === 2) extra.firstYear = '1851';
		return { ...b, ...extra };
	});
}

/** Which test books are special. */
export const CASE = { docsouth: 0, cyrillic: 1, kepub: 3, noFile: 4, noCover: 5 };

export async function feedEnv() {
	const env = await mirrorEnv();
	const db = env.store.db;
	let books: Book[] = [];
	const seed = async (
		info = { name: 'Test Library', tagline: 'A shelf for tests', takedown: '' }
	) => {
		await env.reset();
		books = await fixtureBooks();
		const statements = [
			db
				.prepare(
					`INSERT INTO catalog (id, sha256, previous_sha256, book_count, committed_at) VALUES (1, ?, NULL, ?, ?)`
				)
				.bind(CATALOGUE_SHA, books.length, UPDATED)
		];
		books.forEach((b, i) => {
			statements.push(
				db
					.prepare(
						`INSERT INTO book (id, metadata, metadata_hash, cover_sha256, is_news, updated_at) VALUES (?, ?, ?, ?, 0, ?)`
					)
					.bind(b.id, JSON.stringify(b), sha(i), i === CASE.noCover ? null : sha(1000 + i), UPDATED)
			);
			if (i === CASE.noFile) return;
			statements.push(
				db
					.prepare(`INSERT INTO book_file (book_id, format, sha256, size) VALUES (?, 'EPUB', ?, ?)`)
					.bind(b.id, sha(2000 + i), 1000 + i)
			);
			if (i === CASE.kepub)
				statements.push(
					db
						.prepare(
							`INSERT INTO book_file (book_id, format, sha256, size) VALUES (?, 'KEPUB', ?, ?)`
						)
						.bind(b.id, sha(3000 + i), 2000 + i)
				);
		});
		await db.batch(statements);
		return info;
	};
	const context = async (path: string, info?: FeedContext['info']): Promise<FeedContext> => {
		const url = new URL(`http://localhost${path}`);
		return {
			db,
			info: info ?? { name: 'Test Library', tagline: 'A shelf for tests', takedown: '' },
			catalogue: { sha256: CATALOGUE_SHA, updated: UPDATED },
			url,
			path: url.pathname + url.search
		};
	};
	return { env, db, seed, context, books: () => books };
}

/** Parse a feed and check what every feed must have (contracts/opds.md, "Every feed"). */
export function parseFeed(xml: string) {
	const errors: string[] = [];
	const doc = new DOMParser({
		onError: (level, msg) => {
			if (level !== 'warning') errors.push(msg);
		}
	}).parseFromString(xml, 'application/xml');
	expect(errors).toEqual([]);
	const root = doc.documentElement!;
	expect(root.localName).toBe('feed');
	expect(root.namespaceURI).toBe(ATOM);
	for (const name of ['id', 'title', 'updated'])
		expect(child(root, name)?.textContent?.trim(), `feed ${name}`).toBeTruthy();
	const links = (el: Element) =>
		[...el.getElementsByTagNameNS(ATOM, 'link')].filter((l) => l.parentNode === el);
	const entries = [...root.getElementsByTagNameNS(ATOM, 'entry')];
	return {
		root,
		entries,
		links: links(root),
		link: (rel: string) => links(root).find((l) => l.getAttribute('rel') === rel),
		entryLinks: links,
		text: (el: Element, name: string) => child(el, name)?.textContent ?? null
	};
}

function child(el: Element, name: string): Element | undefined {
	return [...el.childNodes].find(
		(n): n is Element => n.nodeType === 1 && (n as Element).localName === name
	);
}
