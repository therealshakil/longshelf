/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * Installable, offline-first shell (spec 003 US4, research R6). SvelteKit's own service worker,
 * no plugin.
 * - App shell (built JS/CSS, fonts, icons, the start page) is precached per version.
 * - Covers are cache-first: their URL is the image's hash, so they never change.
 * - The catalogue and reading places (spec 004) are network-first with the last copy as fallback.
 * - Author details (spec 007) are network-first too, in their own cache; a 404 means the
 *   service was turned off, so the cached copy is dropped. Author photos are cache-first,
 *   like covers.
 * - Pages are network-first, falling back to the cached start page offline.
 * - Book files the owner downloaded (spec 004, DR-0013) are answered from `books-v1`, which the
 *   page fills; files that weren't downloaded go to the network and are never cached here.
 * - Reading fonts (spec 010, research R1) stay out of the shell, so none downloads until a reader
 *   picks it; the first fetch fills `fonts-v1`, cache-first, so a picked font works offline. The
 *   cache isn't versioned with the app: a changed font gets a new file name.
 * - AI and uploads are never cached.
 * A new version waits until every Longshelf tab is closed, so nothing open is interrupted
 * (FR-021); it takes over on the next open.
 */
import { assets, immutable } from '$app/manifest';
import { version } from '$app/env';
import { self } from '$app/service-worker';

const SHELL = `shell-${version}`;
const COVERS = 'covers-v1';
const CATALOG = 'catalog-v1';
/** Filled by the page (`lib/offline/downloads.ts`); must match its BOOKS_CACHE. */
const BOOKS = 'books-v1';
/** Spec 007. Settings deletes this cache when the owner turns author details off. */
export const DETAILS = 'details-v1';
const PORTRAITS = 'portraits-v1';
/** Spec 010; must match FONTS_CACHE in `lib/reader/fonts.ts`, which the Text sheet checks. */
const FONTS = 'fonts-v1';
/** Tells the page a catalogue came from the cache, and why. */
export const SOURCE_HEADER = 'x-longshelf-source';

// SvelteKit 3 lists paths without a leading slash ("_app/immutable/…"), but requests arrive
// as "/_app/immutable/…": normalise, or nothing matches and the app can't start offline.
const abs = (p: string) => `/${p.replace(/^\/+/, '')}`;
// Sample books and covers are demo data: too large to precache and not part of the shell.
// Reading fonts download only when chosen (spec 010 FR-020).
const SHELL_FILES = [
	...immutable.map((f) => abs(f.path)),
	...assets
		.map((f) => abs(f.path))
		.filter((p) => !p.startsWith('/sample/') && !p.startsWith('/reading-fonts/'))
];

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(SHELL);
			await cache.addAll(SHELL_FILES);
			// The start page, if it can be fetched now (it can't while signed out).
			const start = await fetch('/', { redirect: 'manual' }).catch(() => null);
			if (start?.ok) await cache.put('/', start);
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys())
				if (key.startsWith('shell-') && key !== SHELL) await caches.delete(key);
		})()
	);
});

/**
 * How long the network gets before a cached copy answers instead. A weak signal often doesn't
 * fail, it just never answers; without a limit the app would wait on it indefinitely.
 */
const PATIENCE_MS = 2000;

/**
 * A request and its first answer: the response, null when it failed, or 'slow' when nothing came
 * within PATIENCE_MS. A slow request carries on; `live` is its eventual answer.
 */
function network(request: Request, init?: RequestInit) {
	const live = fetch(request, init).catch(() => null);
	const slow = new Promise<'slow'>((done) => setTimeout(() => done('slow'), PATIENCE_MS));
	return { live, first: Promise.race([live, slow]) };
}

type KeepAlive = (work: Promise<unknown>) => void;

/** True when Cloudflare Access answered with its sign-in redirect instead of the data. */
const signInRedirect = (res: Response) =>
	res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400);

async function cacheFirst(request: Request, name: string) {
	const cache = await caches.open(name);
	const hit = await cache.match(request);
	if (hit) return hit;
	const res = await fetch(request);
	if (res.ok) await cache.put(request, res.clone());
	return res;
}

/**
 * The catalogue or the reading places: the network, else the last copy marked with why. A slow
 * network gets the last copy at once, and a fresh copy is kept for next time when it arrives.
 */
async function lastCopy(request: Request, path: string, keepAlive: KeepAlive) {
	const cache = await caches.open(CATALOG);
	const { live, first } = network(request, { redirect: 'manual' });
	keepAlive(
		live.then(async (res) => {
			if (res?.ok) await cache.put(path, res.clone());
		})
	);
	let res = await first;
	if (res === 'slow') {
		const cached = await cache.match(path);
		if (cached) return marked(cached, 'offline');
		res = await live;
	}
	if (res?.ok || res?.status === 304) return res;
	const reason = res && signInRedirect(res) ? 'sign-in' : res ? null : 'offline';
	const cached = reason ? await cache.match(path) : undefined;
	return cached ? marked(cached, reason!) : (res ?? Response.error());
}

function marked(cached: Response, reason: string) {
	const headers = new Headers(cached.headers);
	headers.set(SOURCE_HEADER, reason);
	return new Response(cached.body, { status: 200, headers });
}

/**
 * Author details (spec 007): the network, else the last copy; a slow network gets the last copy
 * at once. A 404 means the service is off or has nothing yet, so the last copy goes too.
 */
async function details(request: Request, keepAlive: KeepAlive) {
	const cache = await caches.open(DETAILS);
	const { live, first } = network(request, { redirect: 'manual' });
	keepAlive(
		live.then(async (res) => {
			if (res?.ok) await cache.put('/api/details', res.clone());
			else if (res?.status === 404) await cache.delete('/api/details');
		})
	);
	const res = await first;
	if (res && res !== 'slow' && !signInRedirect(res)) return res;
	// Nothing kept and no answer: the pages show without details rather than wait on the signal.
	return (await cache.match('/api/details')) ?? new Response(null, { status: 504 });
}

/**
 * A downloaded book from `books-v1`, under its path. `?download=<name>` (Save a copy) adds the
 * attachment header, as the Worker does. foliate-js fetches files whole, so `Range` gets the full
 * response (T001 spike). Not downloaded: straight to the network.
 */
async function bookFile(request: Request) {
	const url = new URL(request.url);
	const hit = await (await caches.open(BOOKS)).match(url.pathname);
	if (!hit) return fetch(request);
	const name = url.searchParams.get('download');
	if (!name) return hit;
	const headers = new Headers(hit.headers);
	headers.set('content-disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name)}`);
	return new Response(hit.body, { status: 200, headers });
}

/** Pages: the network, else the cached start page (the app routes from there), also when slow. */
async function page(request: Request, keepAlive: KeepAlive) {
	const shell = await caches.open(SHELL);
	const { live, first } = network(request);
	if (new URL(request.url).pathname === '/')
		keepAlive(
			live.then(async (res) => {
				if (res?.ok) await shell.put('/', res.clone());
			})
		);
	const res = await first;
	if (res && res !== 'slow') return res;
	return (await shell.match('/')) ?? (await live) ?? Response.error();
}

async function shellFirst(request: Request) {
	const hit = await (await caches.open(SHELL)).match(request);
	return hit ?? fetch(request);
}

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	const path = url.pathname;
	const keep: KeepAlive = (work) => event.waitUntil(work);

	// Sample covers behave like the mirror's, so the sample build shows offline covers truly.
	if (path.startsWith('/api/covers/') || path.startsWith('/sample/covers/'))
		event.respondWith(cacheFirst(request, COVERS));
	else if (path.startsWith('/api/portraits/')) event.respondWith(cacheFirst(request, PORTRAITS));
	else if (path.startsWith('/reading-fonts/') && path.endsWith('.woff2'))
		event.respondWith(cacheFirst(request, FONTS));
	else if (path === '/api/details') event.respondWith(details(request, keep));
	else if (path === '/api/catalog' || path === '/api/progress')
		event.respondWith(lastCopy(request, path, keep));
	else if (path.startsWith('/api/files/') || path.startsWith('/sample/books/'))
		event.respondWith(bookFile(request));
	else if (request.mode === 'navigate') event.respondWith(page(request, keep));
	else if (SHELL_FILES.includes(path)) event.respondWith(shellFirst(request));
	// Everything else (AI, uploads, other sample data) goes straight to the network.
});
