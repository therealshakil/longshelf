// The public OPDS feed (spec 009, contracts/opds.md).
import { answer } from '#lib/server/opds/feed.ts';
import { collectionsPage } from '#lib/server/opds/pages.ts';
import { NAVIGATION } from '#lib/server/opds/xml.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ request }) => answer(request, NAVIGATION, collectionsPage);
