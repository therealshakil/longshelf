/**
 * Feed search finds what the site's search finds (spec 009 FR-006, T016).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createBookSearch } from '../../src/lib/search/book-search.ts';
import { searchPage } from '../../src/lib/server/opds/pages.ts';
import { ATOM, CASE, feedEnv, parseFeed } from './opds-fixtures.ts';

let f: Awaited<ReturnType<typeof feedEnv>>;
beforeAll(async () => {
	f = await feedEnv();
}, 60_000);
afterAll(() => f?.env.dispose());
beforeEach(async () => {
	await f.seed();
});

const ids = (entries: Element[]) =>
	entries.map((e) => e.getElementsByTagNameNS(ATOM, 'id')[0].textContent!.split(':book:')[1]);

describe('search', () => {
	it.each(['twain', 'huckleberry', 'huckelberry', 'пушкин', 'zzzz nothing'])(
		'returns the site’s results for “%s”',
		async (q) => {
			const listed = f.books().filter((_, i) => i !== CASE.noFile);
			const site = createBookSearch(listed)(q, Infinity).items.map((i) => i.book.id);
			const feed = parseFeed(
				await searchPage(await f.context(`/opds/search?q=${encodeURIComponent(q)}`))
			);
			expect(ids(feed.entries)).toEqual(site.slice(0, 25));
			expect(feed.root.getElementsByTagName('opensearch:totalResults')[0].textContent).toBe(
				String(site.length)
			);
		}
	);

	it('answers an empty feed for an empty query', async () => {
		const feed = parseFeed(await searchPage(await f.context('/opds/search?q=')));
		expect(feed.entries).toHaveLength(0);
	});

	it('keeps the query in its paging links', async () => {
		const feed = parseFeed(await searchPage(await f.context('/opds/search?q=the')));
		expect(feed.link('first')?.getAttribute('href')).toBe('/opds/search?q=the');
	});
});
