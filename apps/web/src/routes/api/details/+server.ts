import { mirrorStore } from '#lib/server/mirror/http.ts';
import { serveDetails } from '#lib/server/lookups/serve.ts';
import type { RequestHandler } from './$types';

/** Author details and first-published years (spec 006, contracts/details-api.md). */
export const GET: RequestHandler = ({ request }) => serveDetails(mirrorStore(), request);
