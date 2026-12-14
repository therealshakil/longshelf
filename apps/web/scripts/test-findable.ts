/**
 * Can a public library be found? (spec 016 SC-001 to SC-004, quickstart.md)
 *   pnpm --filter web test:findable https://diaspora.example          while it's closed
 *   pnpm --filter web test:findable https://diaspora.example --open   once it's open
 * Reads it as a crawler that runs no scripts: every book, writer and shelf has its own title,
 * summary and text; old numbers lead to names; made-up addresses aren't here; and crawlers are told
 * the right thing. About 750 requests, a few at a time. On demand, never part of build or deploy.
 */
import { parseArgs } from 'node:util';
import { shelfSlug } from '@longshelf/shared/library';
import type { MirrorCatalog } from '@longshelf/shared/library/catalog';

const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: { open: { type: 'boolean', default: false } }
});
const base = (positionals[0] ?? '').replace(/\/+$/, '');
if (!base) {
	console.error('Usage: pnpm --filter web test:findable <https://a-public-library> [--open]');
	process.exit(2);
}
const AT_ONCE = 6;

let failures = 0;
const check = (ok: boolean, line: string, wrong: string[] = []) => {
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${line}`);
	for (const w of wrong.slice(0, 5)) console.log(`       ${w}`);
	if (wrong.length > 5) console.log(`       and ${wrong.length - 5} more`);
	if (!ok) failures++;
};

/** Tries again when the connection drops. Any answer from the library, good or bad, is kept. */
async function reach(url: string, init?: RequestInit): Promise<Response> {
	for (let left = 3; ; left--) {
		try {
			return await fetch(url, init);
		} catch (err) {
			if (!left) throw err;
			await new Promise((r) => setTimeout(r, 2000));
		}
	}
}

async function get(path: string) {
	const res = await reach(base + path, {
		redirect: 'manual',
		headers: { 'user-agent': 'longshelf-findable-check' }
	});
	return {
		status: res.status,
		robots: res.headers.get('x-robots-tag'),
		location: res.headers.get('location'),
		html: await res.text()
	};
}

/** Runs `fn` over a list, a few at a time, so the check stays gentle on the daily allowance. */
async function each<T, R>(list: T[], fn: (x: T) => Promise<R>): Promise<R[]> {
	const out: R[] = [];
	for (let i = 0; i < list.length; i += AT_ONCE)
		out.push(...(await Promise.all(list.slice(i, i + AT_ONCE).map(fn))));
	return out;
}

const plain = (html: string) =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&#39;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();
const tag = (html: string, re: RegExp) => plain(re.exec(html)?.[1] ?? '');

const catalog = (await (await reach(`${base}/api/catalog`)).json()) as MirrorCatalog;
const writers = new Map(catalog.books.flatMap((b) => b.authors.map((a) => [a.id, a.name])));
const shelves = new Map<string, string>();
for (const b of catalog.books) {
	for (const g of b.genres ?? []) shelves.set(`/library/shelf/genre/${shelfSlug(g)}`, g);
	for (const c of [...(b.collections ?? []), ...(b.collection ? [b.collection] : [])])
		shelves.set(`/library/shelf/collection/${shelfSlug(c)}`, c);
}
console.log(
	`${base}: ${catalog.books.length} books, ${writers.size} writers, ${shelves.size} shelves, expected ${flags.open ? 'open' : 'closed'}`
);

// Old numbers first: they say where each writer's page is (SC-002).
const moved = await each([...writers], async ([id, name]) => ({
	id,
	name,
	...(await get(`/library/authors/${id}`))
}));
const lost = moved.filter((m) => m.status !== 301 || !m.location?.startsWith('/library/authors/'));
check(
	!lost.length,
	`${moved.length - lost.length} of ${moved.length} numbered writer links lead to a name`,
	lost.map((m) => `${m.id} ${m.name}: ${m.status}`)
);

// Every page has its own title, summary and text (SC-001).
const expected = new Map<string, string>([
	['/', ''],
	['/about', 'About'],
	['/takedown', 'taken down'],
	['/opds-feed', 'e-reader'],
	...catalog.books.map((b): [string, string] => [`/book/${b.id}`, b.title]),
	...moved.flatMap((m): [string, string][] => (m.location ? [[m.location, m.name]] : [])),
	...shelves
]);
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
const pages = await each([...expected], async ([path, heading]) => {
	const r = await get(path);
	const text = /<div id="page-text">([\s\S]*?)<\/main>/.exec(r.html)?.[1] ?? '';
	return {
		path,
		status: r.status,
		robots: r.robots,
		heading,
		h1: tag(text, /<h1[^>]*>([\s\S]*?)<\/h1>/),
		title: tag(r.html, /<title>([\s\S]*?)<\/title>/),
		summary: tag(r.html, /name="description" content="([^"]*)"/),
		canonical: tag(r.html, /rel="canonical" href="([^"]*)"/)
	};
});
const bad = pages.filter(
	(p) => p.status !== 200 || !p.h1 || !p.summary || !p.title || !p.h1.includes(squash(p.heading))
);
check(
	!bad.length,
	`${pages.length - bad.length} of ${pages.length} pages carry their own heading, title and summary`,
	bad.map((p) => `${p.path}: ${p.status} "${p.h1}"`)
);
const seen = new Map<string, string>();
const repeats: string[] = [];
for (const p of pages) {
	const other = seen.get(p.title);
	if (other) repeats.push(`"${p.title}": ${other} and ${p.path}`);
	seen.set(p.title, p.path);
}
check(!repeats.length, 'no two pages share a title', repeats);
const astray = pages.filter((p) => p.canonical !== base + p.path);
check(
	!astray.length,
	'each page names its own address',
	astray.map((p) => `${p.path}: ${p.canonical}`)
);

// Made-up addresses (SC-003).
const madeUp = Array.from({ length: 20 }, (_, i) =>
	i % 4 === 0
		? `/book/not-a-book-${i}`
		: i % 4 === 1
			? `/library/authors/nobody-${i}`
			: `/library/shelf/${i % 4 === 2 ? 'genre' : 'collection'}/nothing-${i}`
);
const absent = await each(madeUp, async (path) => ({ path, ...(await get(path)) }));
const found = absent.filter((r) => r.status !== 404 || !r.robots?.includes('noindex'));
check(
	!found.length,
	`${madeUp.length - found.length} of ${madeUp.length} made-up addresses aren’t here`,
	found.map((r) => `${r.path}: ${r.status}`)
);

// What crawlers are told (FR-011 to FR-018).
const wrong = pages.filter((p) =>
	flags.open ? p.robots !== null : p.robots !== 'noindex, nofollow'
);
check(
	!wrong.length,
	flags.open ? 'every listed page may be listed' : 'every page asks not to be listed',
	wrong.map((p) => `${p.path}: ${p.robots}`)
);
const others = [
	`/read/${catalog.books[0].id}`,
	'/search?q=a',
	'/settings',
	'/api/catalog',
	'/opds'
];
const loose = (await each(others, async (path) => ({ path, ...(await get(path)) }))).filter(
	(r) => !r.robots?.includes('noindex')
);
check(
	!loose.length,
	'the reader, search, settings, catalogue and feed ask not to be listed',
	loose.map((r) => r.path)
);
const robots = await get('/robots.txt');
check(
	robots.status === 200 &&
		robots.html.includes('ai-train=no') &&
		robots.html.includes('Sitemap:') === flags.open,
	'robots.txt asks for no AI training, and names the list of pages only when open'
);
const map = await get('/sitemap.xml');
if (flags.open) {
	const inMap = new Set([...map.html.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => plain(m[1])));
	const off = [
		...[...expected.keys()].filter((path) => !inMap.has(base + path)).map((x) => `missing ${x}`),
		...[...inMap].filter((u) => !expected.has(u.slice(base.length))).map((x) => `extra ${x}`)
	];
	check(!off.length, `the list of pages holds all ${expected.size} and nothing else`, off);
} else check(map.status === 404, 'there’s no list of pages while closed');

console.log(failures ? `\n${failures} to look at.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
