// The public OPDS feed (spec 009, contracts/opds.md).
import { answer } from '#lib/server/opds/feed.ts';
import { shelfPage } from '#lib/server/opds/pages.ts';
import { ACQUISITION } from '#lib/server/opds/xml.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ request, params }) =>
	answer(request, ACQUISITION, (c) => shelfPage(c, 'collections', params.slug));
