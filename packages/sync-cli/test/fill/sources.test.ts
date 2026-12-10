import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	fetchGutenberg,
	fetchStandardEbooks,
	FetchError,
	politeHttp,
	seDownloads,
	seFind,
	seRefresh,
	titleKey,
	type Http
} from '../../src/fill/sources.ts';
import type { FillItem } from '../../src/fill/list.ts';

// Shapes copied from Standard Ebooks' pages (checked 2026-11-29); the books are public domain.
const AUTHOR_PAGE = `
<p><a href="/ebooks/claude-mckay/banjo" property="schema:url"><span property="schema:name">Banjo</span></a></p>
<p><a href="/ebooks/claude-mckay/home-to-harlem" property="schema:url"><span property="schema:name">Home to Harlem</span></a></p>`;
const BOOK_PAGE = `
<a href="/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.epub">
<a href="/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.azw3">
<a href="/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.kepub.epub">
<a href="/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo_advanced.epub">`;

const enc = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;
/** The start of a zip archive, which every EPUB is. */
const ZIP = 'PK\u0003\u0004 book';

function fakeHttp(pages: Record<string, string>) {
	const asked: string[] = [];
	const http: Http = {
		async get(url) {
			asked.push(url);
			return url in pages ? enc(pages[url]) : null;
		}
	};
	return { http, asked };
}

const item = (over: Partial<FillItem>): FillItem => ({
	kind: 'standardebooks',
	ref: 'claude-mckay',
	author: 'Claude McKay',
	title: 'Banjo',
	lang: 'en',
	url: 'https://standardebooks.org/ebooks/claude-mckay',
	...over
});

let dir: string;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'longshelf-fill-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('Standard Ebooks', () => {
	it('finds a book on its author page by title, ignoring a leading article and case', () => {
		expect(seFind(AUTHOR_PAGE, 'claude-mckay', 'Home to Harlem')).toBe(
			'claude-mckay/home-to-harlem'
		);
		expect(seFind(AUTHOR_PAGE, 'claude-mckay', 'banjo')).toBe('claude-mckay/banjo');
		expect(seFind(AUTHOR_PAGE, 'claude-mckay', 'Harlem Shadows')).toBeNull();
		expect(titleKey('The Souls of Black Folk')).toBe('souls of black folk');
	});

	it('takes the plain EPUB and the KEPUB, never the advanced EPUB', () => {
		expect(seDownloads(BOOK_PAGE)).toEqual({
			epub: '/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.epub',
			kepub: '/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.kepub.epub'
		});
	});

	it('downloads both files and names the source by the book path', async () => {
		const { http, asked } = fakeHttp({
			'https://standardebooks.org/ebooks/claude-mckay': AUTHOR_PAGE,
			'https://standardebooks.org/ebooks/claude-mckay/banjo': BOOK_PAGE,
			'https://standardebooks.org/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.epub': ZIP,
			'https://standardebooks.org/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.kepub.epub':
				ZIP
		});
		const got = await fetchStandardEbooks(item({}), dir, http);
		expect(got.id).toBe('claude-mckay/banjo');
		expect(got.files.map((f) => f.format)).toEqual(['EPUB', 'KEPUB']);
		expect(existsSync(join(dir, 'book.kepub'))).toBe(true);
		expect(asked.some((u) => u.includes('_advanced'))).toBe(false);
	});

	// Since late 2026 a download link first answers with a thank-you page (checked 2026-12-06).
	const THANKS = (to: string) =>
		`<html><head><meta http-equiv="refresh" content="0; url=${to}" /></head></html>`;

	it('follows the thank-you page to the file through its token', async () => {
		const epub = '/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.epub';
		const kepub = '/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.kepub.epub';
		const { http } = fakeHttp({
			'https://standardebooks.org/ebooks/claude-mckay': AUTHOR_PAGE,
			'https://standardebooks.org/ebooks/claude-mckay/banjo': BOOK_PAGE,
			[`https://standardebooks.org${epub}`]: THANKS(`${epub}?download-token=1.abc`),
			[`https://standardebooks.org${epub}?download-token=1.abc`]: ZIP,
			[`https://standardebooks.org${kepub}`]: THANKS(`${kepub}?download-token=2.def`),
			[`https://standardebooks.org${kepub}?download-token=2.def`]: ZIP
		});
		const got = await fetchStandardEbooks(item({}), dir, http);
		expect(got.files.map((f) => f.format)).toEqual(['EPUB', 'KEPUB']);
		expect(seRefresh(THANKS('/x.epub?download-token=1.a&amp;b'))).toBe(
			'/x.epub?download-token=1.a&b'
		);
	});

	it('never saves a web page as a book', async () => {
		const { http } = fakeHttp({
			'https://standardebooks.org/ebooks/claude-mckay': AUTHOR_PAGE,
			'https://standardebooks.org/ebooks/claude-mckay/banjo': BOOK_PAGE,
			'https://standardebooks.org/ebooks/claude-mckay/banjo/downloads/claude-mckay_banjo.epub':
				'<html>Your download has started</html>'
		});
		await expect(fetchStandardEbooks(item({}), dir, http)).rejects.toThrow(FetchError);
	});
});

describe('Gutenberg', () => {
	it('downloads from the pglaf mirror, falling back to the older EPUB', async () => {
		const { http, asked } = fakeHttp({
			'https://gutenberg.pglaf.org/cache/epub/1452/pg1452-images.epub': 'epub'
		});
		const got = await fetchGutenberg(item({ kind: 'gutenberg', ref: '1452' }), dir, http);
		expect(got).toEqual({ id: '1452', files: [{ format: 'EPUB', path: join(dir, 'book.epub') }] });
		expect(asked.every((u) => u.startsWith('https://gutenberg.pglaf.org/'))).toBe(true);
	});

	it('says plainly when the mirror has nothing', async () => {
		const { http } = fakeHttp({});
		await expect(fetchGutenberg(item({ kind: 'gutenberg', ref: '9' }), dir, http)).rejects.toThrow(
			'the Gutenberg mirror has no EPUB for ebook 9'
		);
	});
});

describe('politeHttp', () => {
	it('waits between requests and reads a 404 as nothing', async () => {
		const times: number[] = [];
		const http = politeHttp(50, (async () => {
			times.push(Date.now());
			return new Response(null, { status: times.length === 1 ? 200 : 404 });
		}) as typeof fetch);
		expect(await http.get('https://example.org/a')).not.toBeNull();
		expect(await http.get('https://example.org/b')).toBeNull();
		expect(times[1] - times[0]).toBeGreaterThanOrEqual(45);
	});

	it('tries again when a site refuses the connection, then gives up with a FetchError', async () => {
		let calls = 0;
		const flaky = politeHttp(
			0,
			(async () => {
				if (++calls < 3) throw new TypeError('fetch failed');
				return new Response('ok');
			}) as typeof fetch,
			[1, 1]
		);
		expect(await flaky.get('https://example.org/a')).not.toBeNull();
		expect(calls).toBe(3);

		calls = 0;
		const down = politeHttp(
			0,
			(async () => {
				calls++;
				throw new TypeError('fetch failed');
			}) as typeof fetch,
			[1, 1]
		);
		await expect(down.get('https://example.org/b')).rejects.toBeInstanceOf(FetchError);
		expect(calls).toBe(3);
	});

	it('turns a download that stops partway into a FetchError, so the run goes on', async () => {
		// The timeout covers the body: a slow EPUB rejects while it's being read (2026-12-04 fill).
		const body = new ReadableStream({
			start(c) {
				c.error(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
			}
		});
		const http = politeHttp(0, (async () => new Response(body)) as typeof fetch);
		await expect(http.get('https://example.org/slow.epub')).rejects.toBeInstanceOf(FetchError);
	});
});
