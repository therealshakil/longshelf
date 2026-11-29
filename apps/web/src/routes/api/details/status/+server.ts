import { json } from '@sveltejs/kit';
import { mirrorStore } from '#lib/server/mirror/http.ts';
import { detailsStatus } from '#lib/server/lookups/serve.ts';
import type { RequestHandler } from './$types';

/** What Settings shows about the author service (spec 007 US3). */
export const GET: RequestHandler = async () =>
	json(await detailsStatus(mirrorStore().db), {
		headers: { 'cache-control': 'private, no-store' }
	});
