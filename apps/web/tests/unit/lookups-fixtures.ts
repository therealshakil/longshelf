/**
 * Saved source responses and a seeded library for the spec 007 lookups tests. `fetch` is
 * answered from fixtures/sources.json, so no request leaves a test.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fixtures from '../../src/lib/server/lookups/fixtures/sources.json' with { type: 'json' };
import { runLookups } from '../../src/lib/server/lookups/run.ts';

const PHOTO = readFileSync(
	join(import.meta.dirname, '../../src/lib/server/lookups/fixtures/portrait.jpg')
);

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});

/** Answers each source from the saved responses. */
export const sources = (async (input: string) => {
	const url = new URL(input);
	const p = url.searchParams;
	if (url.host === 'openlibrary.org' && url.pathname === '/search.json') {
		const isbn = p.get('isbn');
		if (isbn)
			return json((fixtures.openlibraryIsbn as Record<string, unknown>)[isbn] ?? { docs: [] });
		const key = `${p.get('title')}|${p.get('author')}`;
		return json((fixtures.openlibraryTitle as Record<string, unknown>)[key] ?? { docs: [] });
	}
	if (url.host === 'openlibrary.org') return json({ remote_ids: {} });
	if (url.host === 'query.wikidata.org') {
		const ids = [...(p.get('query') ?? '').matchAll(/"(OL\d+A)"/g)].map((m) => m[1]);
		const bindings = fixtures.sparql.results.bindings.filter((b) => ids.includes(b.olid.value));
		return json({ head: fixtures.sparql.head, results: { bindings } });
	}
	if (url.host === 'en.wikipedia.org') {
		const title = decodeURIComponent(url.pathname.split('/').pop()!);
		const page = (fixtures.wikipedia as Record<string, unknown>)[title];
		return page
			? json(page)
			: json({ type: 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found' }, 404);
	}
	if (url.host === 'commons.wikimedia.org') {
		const title = p.get('titles')!.replace(/_/g, ' ');
		const page = fixtures.commons.find((c) => c.title === title);
		return json({ query: { pages: page ? [page] : [] } });
	}
	if (url.host.endsWith('wikimedia.org'))
		return new Response(PHOTO, { headers: { 'Content-Type': 'image/jpeg' } });
	throw new Error(`unexpected request ${input}`);
}) as typeof fetch;

export const BOOKS = [
	['book-pp', '9780141439518', 'Pride and Prejudice', 'a-austen', 'Jane Austen', '2003'],
	['book-na', '9780141439792', 'Northanger Abbey: Lady Susan', 'a-austen', 'Jane Austen', '2003'],
	['book-fr', '9780141439471', 'Frankenstein', 'a-shelley', 'Shelley, Mary', '1818'],
	['book-md', '9780142437247', 'Moby-Dick', 'a-melville', 'Herman Melville', '2001'],
	['book-s1', '9780000000002', 'First Smith', 'a-smith', 'John Smith', '2000'],
	['book-s2', '9780000000019', 'Second Smith', 'a-smith', 'John Smith', '2000'],
	['book-ad', '9780000000026', 'Ada Book', 'a-ada', 'Ada Example', '2000']
] as const;

export async function seed(db: D1Database) {
	for (const [id, isbn, title, authorId, name, pubYear] of BOOKS) {
		const metadata = {
			id,
			title,
			isbn,
			pubYear,
			authors: [{ id: authorId, name, sort: name }],
			tags: ['Private tag']
		};
		await db
			.prepare(
				`INSERT INTO book (id, metadata, metadata_hash, is_news, updated_at) VALUES (?, ?, 'h', 0, '2026-11-29')`
			)
			.bind(id, JSON.stringify(metadata))
			.run();
	}
}

export function runner(db: D1Database, bucket: R2Bucket) {
	let clock = Date.parse('2026-11-29T12:00:00Z');
	const log: string[] = [];
	const run = () =>
		runLookups({
			db,
			bucket,
			contact: 'https://github.com/therealshakil/longshelf',
			version: 'test',
			fetch: sources,
			now: () => clock,
			sleep: async (ms) => {
				clock += ms;
			},
			log
		});
	return {
		log,
		run,
		tick: (ms: number) => (clock += ms),
		async untilEmpty() {
			for (let i = 0; i < 30; i++) {
				await run();
				clock += 5 * 60_000;
				const left = await db
					.prepare('SELECT COUNT(*) AS n FROM lookup_queue')
					.first<{ n: number }>();
				if (!left?.n) return i + 1;
			}
			throw new Error('queue never emptied');
		}
	};
}
