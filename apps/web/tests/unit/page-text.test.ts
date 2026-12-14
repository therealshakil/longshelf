/**
 * What each page says without scripts, what's listed, and what crawlers are told (spec 016 T017,
 * T022; contracts/pages.md), on a local D1 with the licence-free sample books.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Book } from '@longshelf/shared/library';
import { addressBook } from '../../src/lib/server/pages/addresses.ts';
import { isOurs, pageAt, sitemap, type Context } from '../../src/lib/server/pages/build.ts';
import { headTags, textBlock } from '../../src/lib/server/pages/head.ts';
import { openAt, originOf, robotsFor, robotsTxt } from '../../src/lib/server/pages/listing.ts';
import { shorten, type Page } from '../../src/lib/server/pages/text.ts';
import { publish } from '../../src/lib/server/lookups/publish.ts';
import { CASE, CATALOGUE_SHA, feedEnv } from './opds-fixtures.ts';

const ORIGIN = 'https://books.example';
const HOSTILE = `"><script>alert('x')</script> $& %longshelf.text%`;
const info = { name: 'Test Library', tagline: 'A shelf for tests', takedown: 'ask@books.example' };

let f: Awaited<ReturnType<typeof feedEnv>>;
let c: Context;
let books: Book[];
/** Every listed page, read once. */
let all: [path: string, page: Page][];

const save = (b: Book) =>
	f.db.prepare('UPDATE book SET metadata = ? WHERE id = ?').bind(JSON.stringify(b), b.id).run();

beforeAll(async () => {
	f = await feedEnv();
	await f.seed(info);
	books = f.books();
	books[6] = {
		...books[6],
		title: HOSTILE,
		description: HOSTILE,
		genres: [`Genre ${HOSTILE}`],
		authors: [{ id: '900', name: HOSTILE, sort: HOSTILE }]
	};
	books[7] = {
		...books[7],
		description: undefined,
		authors: [
			{ id: '901', name: 'Ellen Craft', sort: 'Craft, Ellen' },
			{ id: '902', name: 'William Craft', sort: 'Craft, William' }
		],
		firstYear: '1860',
		voices: [
			{
				kind: 'review',
				who: 'Ellen Craft',
				year: 1861,
				work: 'The "Liberator"',
				url: 'https://example.org/review',
				text: ['A plain and true account.']
			}
		]
	};
	for (const b of [books[6], books[7]]) await save(b);
	const details = {
		lifeDates: '1826–1891 · American writer',
		bio: {
			text: 'First paragraph.\n\nSecond paragraph.',
			source: 'https://en.wikipedia.org/wiki/Ellen_Craft',
			article: 'Ellen Craft',
			licence: 'CC BY-SA 4.0'
		},
		places: [
			{ year: '1826', label: 'Born', place: 'Clinton' },
			{ year: '1850', label: 'Lived', place: 'Wrongtown' }
		],
		links: [],
		bibliography: [{ title: 'A Wrong Work', year: '1850' }],
		relatedFound: []
	};
	await f.db
		.prepare(
			`INSERT INTO author_detail (author_id, state, details, fetched_at) VALUES ('901', 'matched', ?, '2026-12-14')`
		)
		.bind(JSON.stringify(details))
		.run();
	await publish(f.db, f.env.store.bucket, Date.parse('2026-12-14'), {
		showcase: { reviews: { 'Ellen Craft': { places: ['Wrongtown'], works: ['A Wrong Work'] } } }
	});
	c = { db: f.db, info, origin: ORIGIN, addresses: await addressBook(f.db, CATALOGUE_SHA) };
	all = [];
	for (const path of await listed()) all.push([path, await page(path)]);
}, 120_000);
afterAll(() => f?.env.dispose());

const page = async (path: string): Promise<Page> => {
	const answer = await pageAt(path, c);
	if (!answer || answer === 'missing' || 'redirect' in answer) throw new Error(`no page: ${path}`);
	return answer.page;
};
const listed = async () =>
	[...(await sitemap(c)).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, ''));

describe('page text', () => {
	it('gives every listed page its own title, a summary and its own address', () => {
		const titles = new Map<string, string>();
		for (const [path, p] of all) {
			expect(p.path, path).toBe(path);
			expect(p.body, path).toContain('<h1');
			expect(p.summary.length, path).toBeGreaterThan(20);
			expect(p.summary.length, path).toBeLessThanOrEqual(160);
			expect(titles.get(p.title), `${path} repeats "${p.title}"`).toBeUndefined();
			titles.set(p.title, path);
		}
		expect(titles.size).toBeGreaterThan(60);
	});

	it('says what a book without a description does have', async () => {
		const p = await page(`/book/${books[7].id}`);
		expect(p.title).toBe(`${books[7].title} by Ellen Craft and William Craft (1860)`);
		expect(p.summary).toContain('first published in 1860');
		expect(p.body).toContain('<a href="/library/authors/ellen-craft">Ellen Craft</a>');
		expect(p.body).toContain('<a href="/library/authors/william-craft">William Craft</a>');
		expect(p.body).toContain('A plain and true account.');
		expect(p.body).toContain('Review, written in 1861, a year after the book appeared');
		expect(p.body).not.toContain('There’s no description');
		expect(p.body).toContain('download the EPUB');
	});

	it('has a page for a book with no file or no cover, and no broken link or picture', async () => {
		expect((await page(`/book/${books[CASE.noFile].id}`)).body).not.toContain('download the EPUB');
		const bare = { ...books[CASE.noCover], cover: undefined };
		await save(bare);
		const p = await page(`/book/${bare.id}`);
		expect(headTags(p, info, ORIGIN)).not.toContain('og:image');
	});

	it('credits a source that asks for it', async () => {
		const { body } = await page(`/book/${books[CASE.docsouth].id}`);
		expect(body).toContain('The University Library at the University of North Carolina');
		expect(body).toContain('https://creativecommons.org/licenses/by/4.0/');
	});

	it('shows a writer as published, never what the owner took out', async () => {
		const { body, summary } = await page('/library/authors/ellen-craft');
		expect(body).toContain('<p>First paragraph.</p><p>Second paragraph.</p>');
		expect(body).toContain('From the Wikipedia article');
		expect(body).toContain('1826 · Born · Clinton');
		expect(body).not.toContain('Wrongtown');
		expect(body).not.toContain('A Wrong Work');
		expect(summary).toBe(
			'Ellen Craft, 1826–1891, American writer. 1 book to read free online or download.'
		);
	});

	it('never lets a book’s own text become markup', async () => {
		for (const [path, p] of all) {
			const html = headTags(p, info, ORIGIN).replace(/<script>document[^<]*<\/script>/, '');
			expect(html + textBlock(p), path).not.toMatch(/<script|<\/script/);
		}
		const p = await page(`/book/${books[6].id}`);
		expect(p.body).toContain('&lt;script&gt;');
	});

	it('sends the plain pages’ own words', async () => {
		expect((await page('/about')).body).toContain('About Test Library');
		expect((await page('/takedown')).body).toContain('mailto:ask@books.example');
		expect((await page('/opds-feed')).body).toContain(`${ORIGIN}/opds`);
	});

	it('cuts a long summary at a word', () => {
		const s = shorten('word '.repeat(80));
		expect(s.length).toBeLessThanOrEqual(160);
		expect(s.endsWith('word…')).toBe(true);
	});
});

describe('addresses', () => {
	it('sends an old number to the name', async () => {
		expect(await pageAt('/library/authors/901', c)).toEqual({
			redirect: '/library/authors/ellen-craft'
		});
	});

	it('says so when a book, writer or shelf isn’t here', async () => {
		for (const path of [
			'/book/nope',
			'/book/%E0%A4%A',
			'/library/authors/nobody',
			'/library/shelf/genre/nope',
			'/library/shelf/collection/nope',
			'/library/shelf/other/classics'
		])
			expect(await pageAt(path, c), path).toBe('missing');
		expect(await pageAt('/takedown', { ...c, info: { ...info, takedown: '' } })).toBe('missing');
	});

	it('leaves the reader, search, settings and files alone', () => {
		for (const path of ['/read/x', '/search', '/settings', '/design', '/api/catalog', '/opds/new'])
			expect(isOurs(path), path).toBe(false);
	});

	it('lists every book, writer and shelf once', () => {
		const paths = all.map(([path]) => path);
		expect(new Set(paths).size).toBe(paths.length);
		expect(paths.filter((x) => x.startsWith('/book/'))).toHaveLength(books.length);
		expect(paths.filter((x) => x.startsWith('/library/authors/'))).toHaveLength(c.addresses.size);
		expect(paths.some((x) => /^\/(read|search|api|settings|design|opds$)/.test(x))).toBe(false);
	});
});

describe('what crawlers are told', () => {
	const at = (host: string) => new URL(`https://${host}/`);

	it('opens only a public build, at the address the setting names', () => {
		expect(openAt('books.example', at('books.example'), true)).toBe(true);
		expect(openAt('books.example', at('books.example'), false)).toBe(false);
		expect(openAt('books.example', at('preview.books.example'), true)).toBe(false);
		for (const unset of ['', undefined, '1'])
			expect(openAt(unset, at('books.example'), true)).toBe(false);
	});

	it('names https addresses, except on this machine', () => {
		expect(originOf(new URL('http://books.example/about'))).toBe('https://books.example');
		expect(originOf(new URL('http://localhost:8787/about'))).toBe('http://localhost:8787');
	});

	it('unlists everything while closed, and all but the listed pages when open', () => {
		expect(robotsFor(false, true)).toBe('noindex, nofollow');
		expect(robotsFor(false, false)).toBe('noindex, nofollow');
		expect(robotsFor(true, true)).toBeNull();
		expect(robotsFor(true, false)).toBe('noindex');
	});

	it('keeps the private library’s robots.txt as it was, and asks for no AI training on a public one', () => {
		expect(robotsTxt(false, true, ORIGIN)).toBe('User-agent: *\nDisallow: /\n');
		const closed = robotsTxt(true, false, ORIGIN);
		expect(closed).toContain('search=yes, ai-input=yes, ai-train=no');
		expect(closed).not.toContain('Sitemap');
		expect(closed.split('\n\n')[0]).not.toContain('Disallow');
		expect(robotsTxt(true, true, ORIGIN)).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
	});
});
