// The public OPDS feed (spec 009, contracts/opds.md).
import { answer } from '#lib/server/opds/feed.ts';
import { openSearch } from '#lib/server/opds/pages.ts';
import { OPENSEARCH } from '#lib/server/opds/xml.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ request }) =>
	answer(request, OPENSEARCH, async (c) => openSearch(c.info));
