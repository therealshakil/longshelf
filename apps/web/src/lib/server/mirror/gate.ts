/**
 * Which caller may reach which path (spec 003 FR-015, FR-017; spec 008 contracts/gate-and-ingest.md).
 * Kept apart from the hook so it can be tested without the Worker runtime.
 */
import type { Identity } from './access.ts';

export const ROBOTS = 'noindex, nofollow';

export type Decision = 'allow' | 'refuse' | 'not-found';

/**
 * Reads anyone may make on a public library. Everything else under /api/ is closed there.
 * Pages outside /api/, the OPDS feed under /opds among them (spec 009), are open to reads.
 * The details document and portraits feed the writer pages (spec 008 amendment 2, FR-033).
 */
const PUBLIC_READS = [
	'/api/catalog',
	'/api/covers/',
	'/api/files/',
	'/api/details',
	'/api/portraits/'
];

/**
 * Personal features a public library doesn't have (spec 008 FR-008, FR-009): answered 404.
 * `/api/details/` covers the lookups' status and switch, which belong to Settings; the document
 * itself, `/api/details`, is a public read above. Checked first, so this list wins.
 */
const PUBLIC_ABSENT = ['/api/progress', '/api/ai/', '/api/details/'];

const under = (path: string, prefix: string) =>
	prefix.endsWith('/')
		? path.startsWith(prefix)
		: path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`);

const isRead = (method: string) => method === 'GET' || method === 'HEAD';

/**
 * The gate. `publicReading` is true only when the deployment's `PUBLIC_READING` setting is exactly
 * "1" (see `publicReadingFrom`); anything else means the private rules, so nothing opens by
 * accident. Local runs (dev, e2e preview) may reach anything on a private build; on a public build
 * they get the public rules, so tests see what visitors see, and may still upload to seed it.
 */
export function decide(
	path: string,
	method: string,
	who: Identity | null,
	local: boolean,
	publicReading: boolean
): Decision {
	if (local && !publicReading) return 'allow';
	if (path.startsWith('/api/ingest/')) return local || who?.kind === 'cli' ? 'allow' : 'refuse';
	if (publicReading) {
		if (PUBLIC_ABSENT.some((p) => under(path, p))) return 'not-found';
		if (!isRead(method)) return 'refuse';
		if (!path.startsWith('/api/')) return 'allow';
		return PUBLIC_READS.some((p) => under(path, p)) ? 'allow' : 'refuse';
	}
	if (!who) return 'refuse';
	return who.kind === 'owner' ? 'allow' : 'refuse';
}

/** True when this caller may reach this path on the private library. */
export function allowed(path: string, who: Identity | null, local: boolean): boolean {
	return decide(path, 'GET', who, local, false) === 'allow';
}

/** Public reading is on only for the exact value "1" (fail closed). */
export const publicReadingFrom = (value: unknown) => value === '1';

/** The refusal: plain text, no library data. */
export const refusal = () =>
	new Response('Sign in to Longshelf to continue.', {
		status: 403,
		headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': ROBOTS }
	});

/** A personal feature a public library doesn't have. */
export const notHere = () =>
	new Response('Not found.', {
		status: 404,
		headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': ROBOTS }
	});
