// The public OPDS feed (spec 009, contracts/opds.md).
import { answer } from '#lib/server/opds/feed.ts';
import { searchPage } from '#lib/server/opds/pages.ts';
import { ACQUISITION } from '#lib/server/opds/xml.ts';
import type { RequestHandler } from './$types';

/** The site's search (spec 009 FR-006). */
export const GET: RequestHandler = ({ request }) => answer(request, ACQUISITION, searchPage);
