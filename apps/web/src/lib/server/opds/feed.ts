/**
 * How every feed route answers (spec 009 contracts/opds.md, research R4, R5): only on a public
 * library; cached for five minutes in shared caches and kept in the Workers Cache API per
 * catalogue, so a new upload makes new keys; the catalogue's SHA is the ETag; errors are plain
 * text with no library data.
 */
import { version } from '$app/env';
import { env } from 'cloudflare:workers';
import { IS_PUBLIC } from '#lib/library/index.ts';
import { infoFromVars } from '#lib/library/info.ts';
import { ROBOTS } from '#lib/server/mirror/gate.ts';
import { FeedError, type FeedContext } from './pages.ts';
import { catalogue } from './queries.ts';

const plain = (status: number, text: string) =>
	new Response(text, {
		status,
		headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': ROBOTS }
	});

export const notFound = () => plain(404, 'Not found.');

/** Everything a route needs; null when the library isn't public or has no catalogue yet. */
function context(url: URL): Omit<FeedContext, 'catalogue'> | null {
	if (!IS_PUBLIC) return null;
	const vars = env as unknown as Partial<Env> & Record<string, unknown>;
	if (!vars.DB) return null;
	return {
		db: vars.DB,
		info: infoFromVars(vars),
		url,
		path: url.pathname + url.search
	};
}

/**
 * Answers a feed request. `render` returns the document, or null for "not found". The cache key
 * carries the catalogue's SHA, so answers never outlive the catalogue they were built from.
 */
export async function answer(
	request: Request,
	contentType: string,
	render: (c: FeedContext) => Promise<string | null>
): Promise<Response> {
	const url = new URL(request.url);
	const base = context(url);
	if (!base) return notFound();
	const current = await catalogue(base.db);
	if (!current) return notFound();
	const etag = `"${current.sha256.slice(0, 32)}-${hash(version + base.path)}"`;
	const headers = {
		'content-type': `${contentType};charset=utf-8`,
		'cache-control': 'public, max-age=300',
		etag,
		'x-robots-tag': ROBOTS
	};
	if (request.headers.get('if-none-match') === etag)
		return new Response(null, { status: 304, headers });

	const cache =
		typeof caches === 'undefined' ? null : (caches as unknown as { default: Cache }).default;
	// The build version too, so a deploy never serves answers the previous code built.
	const key = new Request(`${url.origin}/__opds/${version}/${current.sha256}${base.path}`);
	const hit = await cache?.match(key);
	// A cached response's headers are locked, and the server hook adds its own: answer a copy.
	if (hit)
		return new Response(request.method === 'HEAD' ? null : hit.body, {
			headers: new Headers(hit.headers)
		});

	let body: string | null;
	try {
		body = await render({ ...base, catalogue: current });
	} catch (err) {
		if (err instanceof FeedError) return plain(err.status, err.message);
		throw err;
	}
	if (body === null) return notFound();
	const response = new Response(body, { headers });
	await cache?.put(key, response.clone());
	return request.method === 'HEAD' ? new Response(null, { headers }) : response;
}

/** A short, stable hash of a path, for the ETag. */
function hash(text: string): string {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
	return (h >>> 0).toString(36);
}
