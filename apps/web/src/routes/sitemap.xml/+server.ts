import { notHere } from '#lib/server/mirror/gate.ts';
import { sitemapFor } from '#lib/server/pages/serve.ts';
import type { RequestHandler } from './$types';

/** Every listed page (spec 016 FR-015). Not here while the library is closed, or on a private one. */
export const GET: RequestHandler = async ({ url }) => {
	const xml = await sitemapFor(url);
	if (!xml) return notHere();
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=300'
		}
	});
};
