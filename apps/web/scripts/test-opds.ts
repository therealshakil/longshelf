/**
 * Live check of a public library's OPDS feed (spec 009 FR-016, SC-003, quickstart):
 *   pnpm --filter web test:opds https://diaspora.example
 * Fetches the start feed, Newest, Authors and one writer, Genres, a search and the OpenSearch
 * description; checks each parses and carries what every feed needs; downloads the first EPUB
 * through its acquisition link and compares its size with the link's `length`. When `jing` is
 * installed (`! pkexec apt install jing`), each document is also checked against the OPDS 1.2
 * RELAX NG schema in tests/opds/. Reads only; on demand, never part of build, push or deploy.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DOMParser } from '@xmldom/xmldom';

const ATOM = 'http://www.w3.org/2005/Atom';
const OA = 'http://opds-spec.org/acquisition/open-access';
const SCHEMA = join(import.meta.dirname, '../tests/opds/opds-1.2.rnc');

const base = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!base) {
	console.error('Usage: pnpm --filter web test:opds <https://a-public-library>');
	process.exit(2);
}

let failures = 0;
const check = (ok: boolean, line: string) => {
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${line}`);
	if (!ok) failures++;
};

const jing = (() => {
	try {
		execFileSync('jing', [], { stdio: 'ignore' });
		return true;
	} catch (err) {
		return (err as { code?: string }).code !== 'ENOENT';
	}
})();
const scratch = mkdtempSync(join(tmpdir(), 'opds-'));
if (!jing)
	console.log('jing not installed: skipping the schema check (`! pkexec apt install jing`).');

async function get(path: string) {
	const res = await fetch(new URL(path, base));
	return { res, text: await res.text() };
}

function parse(xml: string, label: string) {
	const errors: string[] = [];
	const doc = new DOMParser({
		onError: (level, msg) => {
			if (level !== 'warning') errors.push(msg);
		}
	}).parseFromString(xml, 'application/xml');
	check(errors.length === 0, `${label}: well-formed${errors.length ? ` (${errors[0]})` : ''}`);
	return doc.documentElement!;
}

const links = (el: Element) =>
	[...el.getElementsByTagNameNS(ATOM, 'link')].filter((l) => l.parentNode === el);
const linkTo = (el: Element, rel: string) =>
	links(el)
		.find((l) => l.getAttribute('rel') === rel)
		?.getAttribute('href') ?? null;

/** Fetch and check one feed; returns its root, or null if it couldn't be read. */
async function feed(path: string, label: string): Promise<Element | null> {
	const { res, text } = await get(path);
	const type = res.headers.get('content-type') ?? '';
	check(res.status === 200, `${label} ${path}: ${res.status}`);
	if (res.status !== 200) return null;
	check(type.startsWith('application/atom+xml;profile=opds-catalog'), `${label}: type ${type}`);
	check(!res.headers.get('set-cookie'), `${label}: no cookie`);
	const root = parse(text, label);
	for (const name of ['id', 'title', 'updated'])
		check(!!root.getElementsByTagNameNS(ATOM, name)[0]?.textContent, `${label}: has ${name}`);
	if (jing) {
		const file = join(scratch, `${label.replace(/\W+/g, '-')}.xml`);
		writeFileSync(file, text);
		try {
			execFileSync('jing', ['-c', SCHEMA, file], { stdio: 'pipe' });
			check(true, `${label}: valid OPDS 1.2`);
		} catch (err) {
			check(false, `${label}: schema\n${String((err as { stdout?: Buffer }).stdout ?? err)}`);
		}
	}
	return root;
}

console.log(`OPDS check: ${base}/opds`);
const start = await feed('/opds', 'start');
const sections = start
	? [...start.getElementsByTagNameNS(ATOM, 'entry')].map((e) => links(e)[0]?.getAttribute('href'))
	: [];
check(sections.includes('/opds/new'), 'start: offers Newest');
check(linkTo(start!, 'search') === '/opds/opensearch.xml', 'start: offers search');

const newest = await feed('/opds/new', 'newest');
if (newest) {
	const entries = [...newest.getElementsByTagNameNS(ATOM, 'entry')];
	check(entries.length > 0 && entries.length <= 25, `newest: ${entries.length} entries`);
	const epub = entries
		.flatMap(links)
		.find((l) => l.getAttribute('rel') === OA && l.getAttribute('title') === 'EPUB');
	check(!!epub, 'newest: an EPUB acquisition link');
	if (epub) {
		const res = await fetch(new URL(epub.getAttribute('href')!, base));
		const bytes = (await res.arrayBuffer()).byteLength;
		check(res.status === 200, `download: ${res.status}`);
		check(String(bytes) === epub.getAttribute('length'), `download: ${bytes} bytes, as listed`);
		check(
			(res.headers.get('content-type') ?? '') === 'application/epub+zip',
			'download: EPUB type'
		);
	}
}

const authors = await feed('/opds/authors', 'authors');
const firstAuthor = authors?.getElementsByTagNameNS(ATOM, 'entry')[0];
if (firstAuthor) await feed(links(firstAuthor)[0].getAttribute('href')!, 'author');
if (sections.includes('/opds/genres')) await feed('/opds/genres', 'genres');
const search = await feed('/opds/search?q=douglass', 'search');
check(
	!!search && search.getElementsByTagNameNS(ATOM, 'entry').length > 0,
	'search: finds books for "douglass"'
);
const os = await get('/opds/opensearch.xml');
check(os.res.status === 200 && os.text.includes('{searchTerms}'), 'opensearch description');

console.log(failures ? `${failures} check(s) failed.` : 'All checks passed.');
process.exit(failures ? 1 : 0);
