/**
 * Spec 007 T018, T019: whole runs against a local D1 and R2 with saved source responses.
 * No request leaves the test: `fetch` is answered from fixtures/sources.json.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DetailsDocumentSchema } from '@longshelf/shared/details';
import { publish } from '../../src/lib/server/lookups/publish.ts';
import { runLookups } from '../../src/lib/server/lookups/run.ts';
import { mirrorEnv } from './mirror-env.ts';
import { runner as makeRunner, seed as seedBooks, sources } from './lookups-fixtures.ts';

vi.setConfig({ testTimeout: 60_000 });

let env: Awaited<ReturnType<typeof mirrorEnv>>;
let db: D1Database;
let bucket: R2Bucket;
beforeAll(async () => {
	env = await mirrorEnv();
	({ db, bucket } = env.store);
}, 60_000);
afterAll(() => env?.dispose());
beforeEach(() => env.reset());

const seed = () => seedBooks(db);
const runner = () => makeRunner(db, bucket);

const author = (id: string) =>
	db.prepare('SELECT * FROM author_detail WHERE author_id = ?').bind(id).first<{
		state: string;
		details: string | null;
		photo_sha256: string | null;
		wikidata: string | null;
	}>();

async function currentDocument() {
	const state = await db
		.prepare('SELECT details_sha256 FROM lookup_state')
		.first<{ details_sha256: string }>();
	const object = await bucket.get(`details/${state!.details_sha256}`);
	return DetailsDocumentSchema.parse(JSON.parse(await object!.text()));
}

describe('runLookups', () => {
	it('fills the library from saved responses, within the budget each run', async () => {
		await seed();
		const r = runner();
		const runs = await r.untilEmpty();
		expect(runs).toBeGreaterThan(1);

		for (const id of ['a-austen', 'a-shelley', 'a-melville']) {
			const row = await author(id);
			expect(row?.state).toBe('matched');
			expect(row?.photo_sha256).toMatch(/^[0-9a-f]{64}$/);
			expect(await bucket.head(`portrait/${row!.photo_sha256}`)).not.toBeNull();
		}
		expect((await author('a-austen'))?.wikidata).toBe('Q36322');
		expect(await author('a-smith')).toMatchObject({ state: 'conflict', details: null });
		const ada = await author('a-ada');
		expect(ada?.state).toBe('matched');
		expect(ada?.photo_sha256).toBeNull();

		const na = await db
			.prepare(`SELECT matched_by, first_year FROM work_detail WHERE book_id = 'book-na'`)
			.first();
		expect(na).toEqual({ matched_by: 'title', first_year: 1818 });

		const doc = await currentDocument();
		expect(Object.keys(doc.authors).sort()).toEqual([
			'a-ada',
			'a-austen',
			'a-melville',
			'a-shelley'
		]);
		expect(doc.authors['a-austen']).toMatchObject({
			lifeDates: '1775–1817 · Author, novelist, writer',
			bio: { source: 'https://en.wikipedia.org/wiki/Jane_Austen' },
			portrait: {
				credit: 'Cassandra Austen',
				licence: 'Public domain',
				alt: 'Portrait of Jane Austen',
				source:
					'https://commons.wikimedia.org/wiki/File:CassandraAusten-JaneAusten(c.1810)_hires.jpg'
			}
		});
		expect(doc.authors['a-austen'].portrait?.url).toMatch(/^\/api\/portraits\/[0-9a-f]{64}$/);
		expect(doc.authors['a-ada'].portrait).toBeUndefined();
		// Frankenstein's edition year is its first year, so it isn't listed.
		expect(doc.works).toEqual({
			'book-pp': { firstYear: '1813' },
			'book-na': { firstYear: '1818' },
			'book-md': { firstYear: '1851' },
			'book-s1': { firstYear: '1930' },
			'book-s2': { firstYear: '1990' },
			'book-ad': { firstYear: '1935' }
		});
		const docs = await bucket.list({ prefix: 'details/' });
		expect(docs.objects.length).toBeLessThanOrEqual(2);
	});

	it('sends only ISBNs, IDs, article titles, and a missed book title and first author (FR-002)', async () => {
		await seed();
		const r = runner();
		await r.untilEmpty();
		const allowed = [
			/^https:\/\/openlibrary\.org\/search\.json\?isbn=\d{13}&fields=[a-z_%0-9C]+&limit=1$/,
			/^https:\/\/openlibrary\.org\/search\.json\?title=Northanger\+Abbey&author=Jane\+Austen&fields=[a-z_%0-9C]+&limit=1$/,
			/^https:\/\/openlibrary\.org\/authors\/OL\d+A\.json$/,
			/^https:\/\/query\.wikidata\.org\/sparql\?query=/,
			/^https:\/\/en\.wikipedia\.org\/api\/rest_v1\/page\/summary\/[^/?]+$/,
			/^https:\/\/commons\.wikimedia\.org\/w\/api\.php\?/,
			/^https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//
		];
		for (const url of r.log) {
			expect(
				allowed.some((re) => re.test(url)),
				url
			).toBe(true);
			expect(url).not.toMatch(/book-|Private|Lady\+Susan|a-austen/);
		}
		const sparql = r.log.filter((u) => u.includes('wikidata'));
		for (const u of sparql) {
			const q = decodeURIComponent(new URL(u).searchParams.get('query') ?? '');
			const values = q.match(/VALUES \?\w+ \{([^}]*)\}/)![1];
			expect(values.trim()).toMatch(/^("OL\d+A"|wd:Q\d+)( ("OL\d+A"|wd:Q\d+))*$/);
		}
	});

	it('makes no request when nothing is due', async () => {
		await seed();
		const r = runner();
		await r.untilEmpty();
		r.log.length = 0;
		await r.run();
		expect(r.log).toEqual([]);
	});

	it('calls the global fetch the way the Workers runtime requires', async () => {
		// Workers throws "Illegal invocation" when fetch runs as a method of another object.
		vi.stubGlobal('fetch', function (this: unknown, input: string) {
			if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation');
			return sources(input);
		});
		try {
			await seed();
			const clock = Date.parse('2026-11-29T12:00:00Z');
			await runLookups({
				db,
				bucket,
				contact: 'https://github.com/therealshakil/longshelf',
				now: () => clock,
				sleep: async () => {}
			});
			const done = await db.prepare('SELECT COUNT(*) AS n FROM work_detail').first<{ n: number }>();
			expect(done?.n).toBeGreaterThan(0);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('does nothing while the service is off', async () => {
		await seed();
		await db.prepare('UPDATE lookup_state SET enabled = 0').run();
		const r = runner();
		await r.run();
		expect(r.log).toEqual([]);
		const queued = await db
			.prepare('SELECT COUNT(*) AS n FROM lookup_queue')
			.first<{ n: number }>();
		expect(queued?.n).toBe(0);
	});
});

describe('publish', () => {
	it('keeps the current and previous documents and removes older ones and orphan photos', async () => {
		await seed();
		const now = Date.parse('2026-11-29T12:00:00Z');
		await bucket.put('portrait/orphan', 'x');
		await db
			.prepare(
				`INSERT INTO work_detail (book_id, isbn, ol_work, first_year, fetched_at) VALUES ('book-pp', '9780141439518', 'OL66554W', 1813, '2026-11-29')`
			)
			.run();
		const first = await publish(db, bucket, now);
		await db.prepare(`UPDATE work_detail SET first_year = 1812`).run();
		const second = await publish(db, bucket, now);
		await db.prepare(`UPDATE work_detail SET first_year = 1811`).run();
		const third = await publish(db, bucket, now);
		const keys = (await bucket.list({ prefix: 'details/' })).objects.map((o) => o.key).sort();
		expect(keys).toEqual([`details/${second}`, `details/${third}`].sort());
		expect(keys).not.toContain(`details/${first}`);
		expect(await bucket.head('portrait/orphan')).toBeNull();
		const state = await db
			.prepare('SELECT details_sha256, previous_sha256 FROM lookup_state')
			.first();
		expect(state).toEqual({ details_sha256: third, previous_sha256: second });
	});
});
