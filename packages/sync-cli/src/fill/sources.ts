/**
 * Getting each book's files from its source (spec 008 FR-021, FR-022, research R9).
 *
 * - Standard Ebooks: the list links to the author's page, so the book is found there by its title,
 *   then its EPUB and KEPUB are downloaded from the book's page.
 * - Gutenberg: the EPUB 3 from the pglaf mirror, not the main site (Gutenberg asks bulk downloads to
 *   use mirrors). Checked 2026-11-29: `https://gutenberg.pglaf.org/cache/epub/<id>/pg<id>-images-3.epub`.
 * - DocSouth: see docsouth.ts; its figures come from the Wayback Machine through `Http` too.
 *
 * Every request goes through one `Http`, which pauses between requests so no source is hurried.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FillItem } from './list.ts';

export const USER_AGENT = 'longshelf-fill/1.0 (public-domain library; one request at a time)';
export const PAUSE_MS = 2000;
export const GUTENBERG_MIRROR = 'https://gutenberg.pglaf.org';
export const STANDARD_EBOOKS = 'https://standardebooks.org';

/** One GET at a time, with a pause between requests. Injected in tests. */
export interface Http {
	/** The body, or null on a 404 (or 410). Throws on anything else. */
	get(url: string): Promise<ArrayBuffer | null>;
}

export class FetchError extends Error {}

/** Waits before each retry when a site doesn't answer at all (Standard Ebooks refuses bursts for a while). */
export const RETRY_WAITS_MS = [30_000, 120_000];

export function politeHttp(
	pauseMs = PAUSE_MS,
	fetchImpl: typeof fetch = fetch,
	retryWaitsMs: number[] = RETRY_WAITS_MS
): Http {
	let last = 0;
	return {
		async get(url) {
			let res: Response | undefined;
			for (let attempt = 0; !res; attempt++) {
				const wait = last + pauseMs - Date.now();
				if (wait > 0) await new Promise((r) => setTimeout(r, wait));
				last = Date.now();
				try {
					res = await fetchImpl(url, {
						headers: { 'user-agent': USER_AGENT },
						redirect: 'follow',
						// Ten minutes: some illustrated Gutenberg EPUBs are large and its mirror is slow.
						signal: AbortSignal.timeout(600_000)
					});
				} catch (err) {
					if (attempt >= retryWaitsMs.length)
						throw new FetchError(`couldn't reach ${new URL(url).host} (${(err as Error).message})`);
					await new Promise((r) => setTimeout(r, retryWaitsMs[attempt]));
				}
			}
			if (res.status === 404 || res.status === 410) return null;
			if (!res.ok) throw new FetchError(`${new URL(url).host} answered ${res.status}`);
			// The timeout covers the body too, so a slow download fails this book, not the run.
			try {
				return await res.arrayBuffer();
			} catch (err) {
				throw new FetchError(
					`download from ${new URL(url).host} stopped (${(err as Error).message})`
				);
			}
		}
	};
}

const text = (b: ArrayBuffer) => new TextDecoder().decode(b);

/** Lower case, letters and digits only, for comparing titles. */
export const titleKey = (s: string) =>
	s
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/^(the|a|an)\s+/, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();

/** The books on a Standard Ebooks author page: path and title, in page order. */
export function seBooks(html: string, author: string): { path: string; title: string }[] {
	const out: { path: string; title: string }[] = [];
	const re = new RegExp(
		`href="/ebooks/(${author}/[a-z0-9-]+(?:/[a-z0-9-]+)*)" property="schema:url"><span property="schema:name">([^<]+)</span>`,
		'g'
	);
	for (const m of html.matchAll(re)) out.push({ path: m[1], title: decodeEntities(m[2]) });
	return out;
}

/** The book on an author page whose title matches the list's title (start-of-title match). */
export function seFind(html: string, author: string, title: string): string | null {
	const want = titleKey(title);
	const books = seBooks(html, author);
	const exact = books.find((b) => titleKey(b.title) === want);
	if (exact) return exact.path;
	const prefix = books.find(
		(b) => want.startsWith(titleKey(b.title)) || titleKey(b.title).startsWith(want)
	);
	return prefix?.path ?? null;
}

/** The EPUB and KEPUB links on a Standard Ebooks book page (not the "advanced" EPUB). */
export function seDownloads(html: string): { epub?: string; kepub?: string } {
	const links = [...html.matchAll(/href="([^"]*\/downloads\/[^"]+)"/g)].map((m) => m[1]);
	return {
		epub: links.find(
			(l) => l.endsWith('.epub') && !l.endsWith('.kepub.epub') && !l.includes('_advanced')
		),
		kepub: links.find((l) => l.endsWith('.kepub.epub'))
	};
}

function decodeEntities(s: string): string {
	return s
		.replace(/&amp;/g, '&')
		.replace(/&#8217;|&rsquo;/g, '’')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&quot;/g, '"');
}

/** What a fetched book brings: its files (format and path) and its final source id. */
export interface Fetched {
	id: string;
	files: { format: 'EPUB' | 'KEPUB'; path: string }[];
	/** The printed book's year, when the source says (DocSouth). */
	year?: string;
	/** A cover image separate from the EPUB (DocSouth's original cover). */
	cover?: string;
}

const seAuthorPages = new Map<string, string | null>();

/** Finds a Standard Ebooks book's path (`author/book`) from its author's page. */
export async function resolveStandardEbooks(item: FillItem, http: Http): Promise<string> {
	if (item.ref.includes('/')) return item.ref;
	const author = item.ref;
	if (!seAuthorPages.has(author)) {
		const page = await http.get(`${STANDARD_EBOOKS}/ebooks/${author}`);
		seAuthorPages.set(author, page ? text(page) : null);
	}
	const authorPage = seAuthorPages.get(author);
	if (!authorPage) throw new FetchError(`Standard Ebooks has no page for ${author}`);
	const path = seFind(authorPage, author, item.title);
	if (!path) throw new FetchError(`"${item.title}" isn't on Standard Ebooks' page for ${author}`);
	return path;
}

/** An EPUB (and a KEPUB) is a zip archive: it starts with "PK\x03\x04". */
export const isZip = (body: ArrayBuffer | Uint8Array) => {
	const b = new Uint8Array(body);
	return b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
};

/** The meta-refresh target on Standard Ebooks' "Your download has started" page, with its token. */
export function seRefresh(html: string): string | null {
	const m = /http-equiv="refresh"\s+content="\d+;\s*url=([^"]+)"/i.exec(html);
	return m ? decodeEntities(m[1]) : null;
}

/**
 * One Standard Ebooks file. Since late 2026 a download link answers with a thank-you page whose
 * meta refresh carries a one-time token; follow it once. Anything that still isn't a zip is refused,
 * so a web page is never saved as a book.
 */
async function seFile(link: string, http: Http): Promise<ArrayBuffer | null> {
	let body = await http.get(new URL(link, STANDARD_EBOOKS).href);
	if (body && !isZip(body)) {
		const next = seRefresh(text(body));
		body = next ? await http.get(new URL(next, STANDARD_EBOOKS).href) : null;
	}
	if (body && !isZip(body))
		throw new FetchError(`Standard Ebooks sent a page, not a book, for ${link}`);
	return body;
}

/** Standard Ebooks: find the book on its author's page, then download its EPUB and KEPUB. */
export async function fetchStandardEbooks(
	item: FillItem,
	dir: string,
	http: Http
): Promise<Fetched> {
	const path = await resolveStandardEbooks(item, http);
	const bookPage = await http.get(`${STANDARD_EBOOKS}/ebooks/${path}`);
	if (!bookPage) throw new FetchError(`Standard Ebooks has no page at ${path}`);
	const links = seDownloads(text(bookPage));
	if (!links.epub) throw new FetchError(`no EPUB link on Standard Ebooks' page for ${path}`);
	const files: Fetched['files'] = [];
	const epub = await seFile(links.epub, http);
	if (!epub) throw new FetchError(`the EPUB for ${path} wasn't there`);
	writeFileSync(join(dir, 'book.epub'), Buffer.from(epub));
	files.push({ format: 'EPUB', path: join(dir, 'book.epub') });
	if (links.kepub) {
		const kepub = await seFile(links.kepub, http);
		if (kepub) {
			writeFileSync(join(dir, 'book.kepub'), Buffer.from(kepub));
			files.push({ format: 'KEPUB', path: join(dir, 'book.kepub') });
		}
	}
	return { id: path, files };
}

/** Gutenberg: the EPUB 3 with images from the pglaf mirror, or the older EPUB if that's missing. */
export async function fetchGutenberg(item: FillItem, dir: string, http: Http): Promise<Fetched> {
	const id = item.ref;
	for (const name of [`pg${id}-images-3.epub`, `pg${id}-images.epub`]) {
		const body = await http.get(`${GUTENBERG_MIRROR}/cache/epub/${id}/${name}`);
		if (body) {
			writeFileSync(join(dir, 'book.epub'), Buffer.from(body));
			return { id, files: [{ format: 'EPUB', path: join(dir, 'book.epub') }] };
		}
	}
	throw new FetchError(`the Gutenberg mirror has no EPUB for ebook ${id}`);
}
