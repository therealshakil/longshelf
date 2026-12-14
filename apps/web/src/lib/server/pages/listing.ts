/**
 * What crawlers are told (spec 016 R5, contracts/pages.md). Everything is unlisted unless the
 * library is open and the page is on the list, so a new page stays out until someone adds it.
 */
import { ROBOTS } from '#lib/server/mirror/gate.ts';

/**
 * Open only on a public build, and only at the address `LISTED_AT` names, so the private library, a
 * preview and a local run stay closed whatever the setting says (FR-018).
 */
export const openAt = (listedAt: unknown, url: URL, isPublic: boolean): boolean =>
	isPublic && typeof listedAt === 'string' && listedAt !== '' && listedAt === url.host;

/** The library's own address for links and previews: always https, except on this machine. */
export const originOf = (url: URL): string =>
	['localhost', '127.0.0.1'].includes(url.hostname) ? url.origin : `https://${url.host}`;

/** The `x-robots-tag` to send, or null for a page that may be listed. */
export const robotsFor = (open: boolean, listed: boolean): string | null =>
	!open ? ROBOTS : listed ? null : 'noindex';

/**
 * Crawlers that collect for AI training, each named on its company's own page (research R5).
 * Asking is all this does. Search and AI answers use other names and stay welcome.
 */
const TRAINING = [
	'GPTBot',
	'ClaudeBot',
	'Google-Extended',
	'Applebot-Extended',
	'CCBot',
	'meta-externalagent'
];

/**
 * A private library turns every crawler away, as before. A public one lets them in even while
 * closed, because a crawler that's kept out never reads a page's "don't list this".
 */
export function robotsTxt(isPublic: boolean, open: boolean, origin: string): string {
	if (!isPublic) return 'User-agent: *\nDisallow: /\n';
	return [
		'User-agent: *',
		'Content-Signal: search=yes, ai-input=yes, ai-train=no',
		'Allow: /',
		'',
		...TRAINING.map((name) => `User-agent: ${name}`),
		'Disallow: /',
		...(open ? ['', `Sitemap: ${origin}/sitemap.xml`] : []),
		''
	].join('\n');
}
