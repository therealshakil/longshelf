// The public OPDS feed (spec 009, contracts/opds.md).
import { answer } from '#lib/server/opds/feed.ts';
import { startPage } from '#lib/server/opds/pages.ts';
import { NAVIGATION } from '#lib/server/opds/xml.ts';
import type { RequestHandler } from './$types';

/** The feed's start (spec 009 FR-004). */
export const GET: RequestHandler = ({ request }) => answer(request, NAVIGATION, startPage);
