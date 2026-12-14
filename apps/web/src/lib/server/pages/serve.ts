/**
 * The Worker's side of spec 016: builds a page's text once per catalogue and keeps it in the
 * Workers cache, as the feed does (spec 009 R5). Nothing here may break a page: on any failure the
 * page is served as it was before, unlisted.
 */
import { version } from '$app/env';
import { env } from 'cloudflare:workers';
import { IS_PUBLIC } from '#lib/library/index.ts';
import { infoFromVars, type LibraryInfo } from '#lib/library/info.ts';
import { addressBook, exceptions } from './addresses.ts';
import { isOurs, pageAt, sitemap, type Context } from './build.ts';
import { headTags, textBlock } from './head.ts';
import { openAt, originOf } from './listing.ts';
import { versions } from './queries.ts';

export interface Parts {
	status: 200 | 404;
	redirect?: string;
	head: string;
	text: string;
	/** May be listed when the library is open. */
	listed: boolean;
}

const vars = () => env as unknown as Partial<Env> & Record<string, unknown>;

/** Whether crawlers may list this library at this address. */
export const isOpen = (url: URL) => openAt(vars().LISTED_AT, url, IS_PUBLIC);

/** This isolate's writers' addresses, kept for one catalogue. */
let kept: { catalogue: string; book: Awaited<ReturnType<typeof addressBook>> } | null = null;

async function context(url: URL): Promise<(Context & { key: string }) | null> {
	const { DB: db } = vars();
	if (!IS_PUBLIC || !db) return null;
	const v = await versions(db);
	if (!v) return null;
	if (kept?.catalogue !== v.catalogue)
		kept = { catalogue: v.catalogue, book: await addressBook(db, v.catalogue) };
	const info = infoFromVars(vars());
	const origin = originOf(url);
	const settings = encodeURIComponent(JSON.stringify(info));
	return {
		db,
		info,
		origin,
		addresses: kept.book,
		key: `${origin}/__pages/${version}/${v.catalogue}/${v.details || 'none'}/${settings}`
	};
}

async function cached<T>(key: string, build: () => Promise<T | null>): Promise<T | null> {
	const cache =
		typeof caches === 'undefined' ? null : (caches as unknown as { default: Cache }).default;
	const hit = await cache?.match(key);
	if (hit) return (await hit.json()) as T;
	const made = await build();
	if (made !== null)
		await cache?.put(
			key,
			new Response(JSON.stringify(made), { headers: { 'cache-control': 'public, max-age=3600' } })
		);
	return made;
}

const MISSING: Parts = { status: 404, head: '', text: '', listed: false };

/** What to add to the page at this address, or null to serve it as before. */
export async function partsFor(url: URL): Promise<Parts | null> {
	if (!IS_PUBLIC || !isOurs(url.pathname)) return null;
	try {
		const c = await context(url);
		if (!c) return null;
		// "Not here" isn't kept: made-up addresses would fill the cache.
		const made = await cached<Parts>(c.key + url.pathname, async () => {
			const answer = await pageAt(url.pathname, c);
			if (!answer || answer === 'missing') return null;
			if ('redirect' in answer) return { ...MISSING, redirect: answer.redirect };
			return {
				status: 200,
				head: headTags(answer.page, c.info, c.origin),
				text: textBlock(answer.page),
				listed: true
			};
		});
		return made ?? MISSING;
	} catch (err) {
		console.error('page text', url.pathname, err);
		return null;
	}
}

/** The library's settings for the page, with the writers' addresses the app can't work out. */
export async function infoFor(url: URL): Promise<LibraryInfo> {
	const info = infoFromVars(vars());
	try {
		const book = kept?.book ?? (await context(url))?.addresses;
		const odd = book && exceptions(book);
		return odd ? { ...info, addresses: odd } : info;
	} catch {
		return info;
	}
}

export async function sitemapFor(url: URL): Promise<string | null> {
	if (!isOpen(url)) return null;
	const c = await context(url);
	return c && (await cached<string>(`${c.key}/sitemap.xml`, () => sitemap(c)));
}
