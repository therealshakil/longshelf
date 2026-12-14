import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { env } from 'cloudflare:workers';
import localCalibre from 'virtual:longshelf/calibre';
import { accessConfig, devIdentity, identityOf } from '#lib/server/mirror/access.ts';
import { decide, notHere, publicReadingFrom, refusal, ROBOTS } from '#lib/server/mirror/gate.ts';
import { infoAttribute, infoFromVars, INFO_PLACEHOLDER } from '#lib/library/info.ts';
import { IS_PUBLIC } from '#lib/library/index.ts';
import { originOf, robotsFor, robotsTxt } from '#lib/server/pages/listing.ts';
import { infoFor, isOpen, partsFor } from '#lib/server/pages/serve.ts';

/**
 * Every request needs the owner's Access sign-in, or the CLI's service token for /api/ingest/*
 * (spec 003 FR-015, FR-017). Fails closed: no valid Access token means 403, so turning Access
 * off by mistake exposes nothing (SC-004). Nothing is indexed (FR-018), except a public library's
 * pages once it's open to search engines (spec 016).
 * A public library (`PUBLIC_READING` exactly "1", spec 008) opens reading to anyone; uploads still
 * need the service token, and personal features answer 404. No cookies are set either way. Its
 * pages also carry their own title, text and link preview (spec 016 R1).
 * With a local Calibre library, AI stays off so no book data leaves this machine (DR-0009).
 */
export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	const open = isOpen(event.url);
	// Answered before the gate: it holds no library data, and every crawler asks for it first.
	if (path === '/robots.txt')
		return new Response(robotsTxt(IS_PUBLIC, open, originOf(event.url)), {
			headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': ROBOTS }
		});
	if (localCalibre && path.startsWith('/api/ai/'))
		return new Response('AI is off when running against a local Calibre library.', {
			status: 404
		});

	const vars = env as unknown as Partial<Record<string, unknown>>;
	const local = devIdentity(event.url, dev, vars);
	const who = local ?? (await identityOf(event.request, accessConfig(vars)));
	const decision = decide(
		path,
		event.request.method,
		who,
		Boolean(local),
		publicReadingFrom(vars.PUBLIC_READING)
	);
	if (decision === 'refuse') return refusal();
	if (decision === 'not-found') return notHere();
	event.locals.identity = who;

	const reads = event.request.method === 'GET' || event.request.method === 'HEAD';
	const parts = reads ? await partsFor(event.url) : null;
	if (parts?.redirect)
		return new Response(null, {
			status: 301,
			headers: {
				location: parts.redirect,
				'cache-control': 'public, max-age=3600',
				'x-robots-tag': robotsFor(open, false)!
			}
		});

	const shell = !path.startsWith('/api/') && !path.startsWith('/opds/');
	const info = infoAttribute(IS_PUBLIC && shell ? await infoFor(event.url) : infoFromVars(vars));
	const fill: Record<string, string> = {
		[INFO_PLACEHOLDER]: info,
		'%longshelf.head%': parts?.head ?? '',
		'%longshelf.text%': parts?.text ?? ''
	};
	let response = await resolve(event, {
		// A function, so a "$&" in a book's text is never read as a pattern.
		transformPageChunk: ({ html }) => html.replace(/%longshelf\.\w+%/g, (key) => fill[key] ?? key)
	});
	// The app's own "not found" page, with the status that says so (spec 016 FR-003).
	if (parts?.status === 404)
		response = new Response(response.body, { status: 404, headers: response.headers });
	const robots = robotsFor(open, parts?.listed === true && response.status === 200);
	if (robots) response.headers.set('x-robots-tag', robots);
	return response;
};
