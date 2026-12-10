/**
 * The OPDS feed's pages against a local D1 (spec 009 T010, T016, T021; contracts/opds.md).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
	authorPage,
	authorsPage,
	collectionsPage,
	FeedError,
	genresPage,
	newPage,
	openSearch,
	shelfPage,
	startPage
} from '../../src/lib/server/opds/pages.ts';
import { ATOM, CASE, feedEnv, parseFeed } from './opds-fixtures.ts';

let f: Awaited<ReturnType<typeof feedEnv>>;
beforeAll(async () => {
	f = await feedEnv();
}, 60_000);
afterAll(() => f?.env.dispose());
beforeEach(async () => {
	await f.seed();
});

const OA = 'http://opds-spec.org/acquisition/open-access';
const titles = (entries: Element[]) =>
	entries.map((e) => e.getElementsByTagNameNS(ATOM, 'title')[0].textContent);

describe('start feed', () => {
	it('names the library and lists only the sections it has', async () => {
		const feed = parseFeed(await startPage(await f.context('/opds')));
		expect(feed.text(feed.root, 'title')).toBe('Test Library');
		expect(feed.text(feed.root, 'subtitle')).toBe('A shelf for tests');
		expect(titles(feed.entries)).toEqual(['Newest', 'Authors', 'Genres', 'Collections']);
		expect(feed.link('search')?.getAttribute('href')).toBe('/opds/opensearch.xml');
		expect(feed.link('start')?.getAttribute('href')).toBe('/opds');
	});

	it('leaves out a section the library has none of', async () => {
		await f.db
			.prepare(`UPDATE book SET metadata = json_remove(metadata, '$.collection', '$.collections')`)
			.run();
		const feed = parseFeed(await startPage(await f.context('/opds')));
		expect(titles(feed.entries)).not.toContain('Collections');
	});
});

describe('Newest', () => {
	it('pages 25 at a time with first, next and last, and counts every listed book', async () => {
		const feed = parseFeed(await newPage(await f.context('/opds/new')));
		expect(feed.entries).toHaveLength(25);
		expect(feed.root.getElementsByTagName('opensearch:totalResults')[0].textContent).toBe('59');
		expect(feed.link('next')?.getAttribute('href')).toBe('/opds/new?page=2');
		expect(feed.link('last')?.getAttribute('href')).toBe('/opds/new?page=3');
		expect(feed.link('previous')).toBeUndefined();
	});

	it('answers an empty feed past the end, and a 400 for a page that isn’t a whole number', async () => {
		const feed = parseFeed(await newPage(await f.context('/opds/new?page=9')));
		expect(feed.entries).toHaveLength(0);
		for (const bad of ['0', 'x', '-1', '1.5'])
			await expect(newPage(await f.context(`/opds/new?page=${bad}`))).rejects.toBeInstanceOf(
				FeedError
			);
	});

	it('orders newest added first', async () => {
		const feed = parseFeed(await newPage(await f.context('/opds/new')));
		const listed = f.books().filter((_, i) => i !== CASE.noFile);
		const newestFirst = [...listed].sort(
			(a, b) => b.addedAt.localeCompare(a.addedAt) || a.id.localeCompare(b.id)
		);
		expect(titles(feed.entries)[0]).toContain(newestFirst[0].title);
	});
});

describe('book entries', () => {
	async function entryFor(index: number) {
		const book = f.books()[index];
		const feed = parseFeed(
			(await authorPage(
				await f.context(`/opds/authors/${book.authors[0].id}`),
				book.authors[0].id
			))!
		);
		const entry = feed.entries.find((e) => feed.text(e, 'id')!.endsWith(`:book:${book.id}`));
		return { feed, entry, book };
	}

	it('carries title, authors, language, summary, genres, cover and every file', async () => {
		const { feed, entry, book } = await entryFor(CASE.kepub);
		expect(entry).toBeDefined();
		const e = entry!;
		expect(feed.text(e, 'title')).toContain(book.title);
		expect(feed.text(e, 'language')).toBe(book.language);
		expect(e.getElementsByTagNameNS(ATOM, 'category')[0].getAttribute('term')).toBeTruthy();
		const links = feed.entryLinks(e);
		expect(links.some((l) => l.getAttribute('rel') === 'http://opds-spec.org/image')).toBe(true);
		const files = links.filter((l) => l.getAttribute('rel') === OA);
		expect(files.map((l) => l.getAttribute('title'))).toEqual(['EPUB', 'Kobo EPUB (KEPUB)']);
		for (const l of files) {
			expect(l.getAttribute('type')).toBe('application/epub+zip');
			expect(Number(l.getAttribute('length'))).toBeGreaterThan(0);
			expect(l.getAttribute('href')).toMatch(/^\/api\/files\/[0-9a-f]{64}\?download=/);
		}
		expect(files[1].getAttribute('href')).toContain('.kepub.epub');
	});

	it('gives a known first year, never an edition year (spec 008 FR-054)', async () => {
		const dated = await entryFor(2);
		expect(dated.feed.text(dated.entry!, 'issued')).toBe('1851');
		const plain = await entryFor(CASE.kepub);
		expect(plain.book.firstYear).toBeUndefined();
		expect(plain.feed.text(plain.entry!, 'issued')).toBeNull();
	});

	it('credits a DocSouth book’s source and licence', async () => {
		const { feed, entry } = await entryFor(CASE.docsouth);
		expect(feed.text(entry!, 'rights')).toContain('CC BY 4.0');
		expect(feed.text(entry!, 'rights')).toContain('University of North Carolina');
		expect(feed.text(entry!, 'content')).toContain('Documenting the American South');
	});

	it('has no cover links for a book without a cover', async () => {
		const { feed, entry } = await entryFor(CASE.noCover);
		expect(
			feed
				.entryLinks(entry!)
				.some((l) => l.getAttribute('rel')!.startsWith('http://opds-spec.org/image'))
		).toBe(false);
	});

	it('keeps a Cyrillic name intact', async () => {
		const xml = (await authorPage(await f.context('/opds/authors/pushkin'), 'pushkin'))!;
		expect(parseFeed(xml).text(parseFeed(xml).root, 'title')).toBe('Александр Пушкин');
	});

	it('leaves a book with no stored file out of every feed', async () => {
		const gone = f.books()[CASE.noFile];
		const all: string[] = [];
		for (let page = 1; page <= 3; page++)
			all.push(await newPage(await f.context(`/opds/new?page=${page}`)));
		expect(all.join('')).not.toContain(`:book:${gone.id}<`);
	});
});

describe('browsing', () => {
	it('lists authors by sort name with counts, each leading to their books', async () => {
		const feed = parseFeed(await authorsPage(await f.context('/opds/authors')));
		expect(feed.entries.length).toBeGreaterThan(0);
		const first = feed.entries[0];
		expect(feed.text(first, 'content')).toMatch(/^\d+ books?$/);
		const href = feed.entryLinks(first)[0].getAttribute('href')!;
		const id = decodeURIComponent(href.split('/').pop()!);
		const books = parseFeed((await authorPage(await f.context(href), id))!);
		expect(books.entries.length).toBeGreaterThan(0);
	});

	it('answers null (not found) for an unknown writer or shelf', async () => {
		expect(await authorPage(await f.context('/opds/authors/nobody'), 'nobody')).toBeNull();
		expect(
			await shelfPage(await f.context('/opds/genres/nothing'), 'genres', 'nothing')
		).toBeNull();
	});

	it('lists the library’s own genres and collections, each leading to its books', async () => {
		const g = parseFeed(await genresPage(await f.context('/opds/genres')));
		expect(titles(g.entries)).toEqual(['Adventure', 'Classics']);
		const adventure = parseFeed(
			(await shelfPage(await f.context('/opds/genres/adventure'), 'genres', 'adventure'))!
		);
		expect(adventure.entries.length).toBeGreaterThan(0);
		const c = parseFeed(await collectionsPage(await f.context('/opds/collections')));
		expect(c.entries.length).toBeGreaterThan(0);
		const slug = decodeURIComponent(
			c.entryLinks(c.entries[0])[0].getAttribute('href')!.split('/').pop()!
		);
		const shelf = parseFeed(
			(await shelfPage(await f.context(`/opds/collections/${slug}`), 'collections', slug))!
		);
		expect(shelf.entries.length).toBeGreaterThan(0);
	});
});

describe('settings (a second public library, FR-010, FR-011)', () => {
	it('names each library from its own settings only', async () => {
		const other = { name: 'Another Shelf', tagline: 'Elsewhere', takedown: '' };
		const xml = await startPage(await f.context('/opds', other));
		const feed = parseFeed(xml);
		expect(feed.text(feed.root, 'title')).toBe('Another Shelf');
		expect(feed.text(feed.root, 'id')).toContain('urn:longshelf:another-shelf:');
		expect(xml).not.toContain('Test Library');
		expect(xml).not.toContain('Diaspora');
		expect(openSearch(other)).toContain('<ShortName>Another Shelf</ShortName>');
	});
});
