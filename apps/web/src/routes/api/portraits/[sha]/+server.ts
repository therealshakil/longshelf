import { mirrorStore } from '#lib/server/mirror/http.ts';
import { servePortrait } from '#lib/server/lookups/serve.ts';
import type { RequestHandler } from './$types';

/** An author photo copied into the mirror (spec 007 FR-009). */
export const GET: RequestHandler = ({ params }) => servePortrait(mirrorStore(), params.sha);
