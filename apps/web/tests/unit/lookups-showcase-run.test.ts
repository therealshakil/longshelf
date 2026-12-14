/**
 * Spec 008 amendment 2, T047 and T048: the public library's lookups against a local D1 and R2.
 * No request leaves the test: Wikidata and Wikipedia answer from fixtures/showcase.json, recorded
 * for Zora Neale Hurston and Israel Campbell on 2026-12-01.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DetailsDocumentSchema } from '@longshelf/shared/details';
import fixtures from '../../src/lib/server/lookups/fixtures/showcase.json' with { type: 'json' };
import { runShowcaseLookups, surname } from '../../src/lib/server/lookups/showcase-run.ts';
import type { ShowcaseWriters } from '../../src/lib/server/lookups/showcase-writers.ts';
import { mirrorEnv } from './mirror-env.ts';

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

const WRITERS: ShowcaseWriters = {
	'Zora Neale Hurston': { qid: 'Q220480' },
	'Israel Campbell': { qid: 'Q126183287' },
	'Langston Hughes': { qid: 'Q188093' }
};

const BOOKS = [
	['b-eyes', 'Their Eyes Were Watching God', 'a-hurston', 'Zora Neale Hurston'],
	['b-bond', 'Bond and Free', 'a-campbell', 'Israel Campbell'],
	['b-weary', 'The Weary Blues', 'a-hughes', 'Langston Hughes'],
	['b-other', 'A Book', 'a-other', 'Someone Not Listed']
] as const;

async function seed() {
	for (const [id, title, authorId, name] of BOOKS)
		await db
			.prepare(
				`INSERT INTO book (id, metadata, metadata_hash, is_news, updated_at) VALUES (?, ?, 'h', 0, '2026-12-01')`
			)
			.bind(
				id,
				JSON.stringify({ id, title, authors: [{ id: authorId, name, sort: name }], tags: [] })
			)
			.run();
}

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const empty = { head: { vars: [] }, results: { bindings: [] } };

const sources = (async (input: string) => {
	const url = new URL(input);
	if (url.host === 'query.wikidata.org') {
		const query = url.searchParams.get('query') ?? '';
		const qid = query.match(/wd:(Q\d+)/)![1];
		const kind = query.includes('wdt:P737') ? 'related' : 'facts';
		return json((fixtures[kind] as Record<string, unknown>)[qid] ?? empty);
	}
	if (url.host === 'en.wikipedia.org') {
		const title = url.searchParams.get('titles')!.replace(/_/g, ' ');
		return json(
			(fixtures.intro as Record<string, unknown>)[title] ?? {
				query: { pages: [{ title, missing: true }] }
			}
		);
	}
	if (url.host === 'commons.wikimedia.org')
		return json({
			query: {
				pages: [
					{
						imageinfo: [
							{
								thumburl: 'https://upload.wikimedia.org/hurston-400.jpg',
								descriptionurl: 'https://commons.wikimedia.org/wiki/File:Hurston.jpg',
								extmetadata: {
									LicenseShortName: { value: 'Public domain' },
									Artist: { value: 'Carl Van Vechten' }
								}
							}
						]
					}
				]
			}
		});
	if (url.host === 'upload.wikimedia.org')
		return new Response(new Uint8Array([255, 216, 255, 224]), {
			headers: { 'Content-Type': 'image/jpeg' }
		});
	throw new Error(`unexpected request ${input}`);
}) as typeof fetch;

function runner(writers: ShowcaseWriters = WRITERS) {
	let clock = Date.parse('2026-12-01T12:00:00Z');
	const log: string[] = [];
	const run = () =>
		runShowcaseLookups({
			db,
			bucket,
			contact: 'https://github.com/therealshakil/longshelf',
			version: 'test',
			fetch: sources,
			now: () => clock,
			sleep: async (ms) => {
				clock += ms;
			},
			log,
			writers
		});
	return { log, run, tick: (ms: number) => (clock += ms) };
}

const author = (id: string) =>
	db
		.prepare('SELECT state, wikidata, details, photo_sha256 FROM author_detail WHERE author_id = ?')
		.bind(id)
		.first<{
			state: string;
			wikidata: string | null;
			details: string | null;
			photo_sha256: string | null;
		}>();

async function currentDocument() {
	const state = await db
		.prepare('SELECT details_sha256 FROM lookup_state')
		.first<{ details_sha256: string }>();
	const object = await bucket.get(`details/${state!.details_sha256}`);
	return DetailsDocumentSchema.parse(JSON.parse(await object!.text()));
}

describe('runShowcaseLookups', () => {
	it('looks writers up by their reviewed item, within the budget each run', async () => {
		await seed();
		const r = runner();
		const perRun: number[] = [];
		for (let i = 0; i < 4; i++) {
			const before = r.log.length;
			await r.run();
			perRun.push(r.log.length - before);
			r.tick(5 * 60_000);
		}
		expect(Math.max(...perRun)).toBeLessThanOrEqual(10);
		expect(perRun.at(-1)).toBe(0);

		expect(await author('a-hurston')).toMatchObject({ state: 'matched', wikidata: 'Q220480' });
		expect((await author('a-hurston'))?.photo_sha256).toMatch(/^[0-9a-f]{64}$/);
		expect(await author('a-campbell')).toMatchObject({ state: 'matched', photo_sha256: null });
		expect(await author('a-other')).toMatchObject({ state: 'unmatched', wikidata: null });
		expect(r.log.some((u) => u.includes('Someone'))).toBe(false);
	});

	it('builds the page: long bio with its article and licence, places, related writers, works and links', async () => {
		await seed();
		const r = runner();
		for (let i = 0; i < 3; i++) {
			await r.run();
			r.tick(5 * 60_000);
		}
		const z = (await currentDocument()).authors['a-hurston'];
		expect(z.bio?.article).toBe('Zora Neale Hurston');
		expect(z.bio?.licence).toBe('CC BY-SA 4.0');
		expect(z.bio?.text.split('\n\n').length).toBeGreaterThan(1);
		expect(z.portrait?.url).toMatch(/^\/api\/portraits\/[0-9a-f]{64}$/);
		expect(z.places?.[0]).toEqual({ year: '1891', label: 'Born', place: 'Notasulga' });
		// Wikidata lists "Zora Neale Hurston House" as a residence: a memorial, left out.
		expect(z.places?.some((p) => p.place.includes('Hurston'))).toBe(false);
		// FR-034: the closest tie wins, not age or a shared movement.
		expect(z.related?.[0]).toEqual({
			name: 'Langston Hughes',
			authorId: 'a-hughes',
			note: 'Wrote Mule Bone with Hurston'
		});
		expect(z.related).toContainEqual({
			name: 'Toni Morrison',
			href: 'https://en.wikipedia.org/wiki/Toni_Morrison',
			note: 'Influenced by Hurston'
		});
		expect(z.related?.some((x) => x.authorId && x.href)).toBe(false);
		// Amendment 3, FR-034: movement peers only from the library, never beyond it.
		expect(z.related?.some((x) => x.href && x.note === 'Harlem Renaissance')).toBe(false);
		const work = (title: string) => z.bibliography.find((w) => w.title === title);
		// Amendment 4, FR-042: works carry no reason, only their year and article where known.
		expect(work("Jonah's Gourd Vine")).toEqual({ title: "Jonah's Gourd Vine", year: '1934' });
		expect(z.bibliography.some((w) => 'reason' in w)).toBe(false);
		// FR-043's order; Wikidata last, credited under the bio rather than listed.
		expect(z.links?.map((l) => l.label)).toEqual([
			'Wikipedia',
			'Project Gutenberg',
			'Library of Congress',
			'SNAC',
			'Wikidata'
		]);

		const c = (await currentDocument()).authors['a-campbell'];
		expect(c.bio).toBeUndefined();
		expect(c.related).toBeUndefined();
		expect(c.lifeDates).toBe('1815–1898 · Clergyman');
	});

	it('applies the review list: hides go, pins lead, and a change rebuilds (FR-037)', async () => {
		await seed();
		const r = runner();
		for (let i = 0; i < 3; i++) {
			await r.run();
			r.tick(5 * 60_000);
		}
		const z0 = (await currentDocument()).authors['a-hurston'];
		expect(z0.related?.some((x) => x.name === 'Fannie Hurst')).toBe(true);

		const hidden = runner({
			...WRITERS,
			'Zora Neale Hurston': {
				...WRITERS['Zora Neale Hurston'],
				review: {
					pin: ['Toni Morrison'],
					related: ['fannie hurst'],
					works: ['Spunk'],
					places: ['Notasulga'],
					description: true
				}
			}
		});
		hidden.tick(Date.parse('2026-12-01T13:00:00Z') - Date.parse('2026-12-01T12:00:00Z'));
		const before = hidden.log.length;
		await hidden.run();
		expect(hidden.log.length).toBe(before);
		const z = (await currentDocument()).authors['a-hurston'];
		expect(z.related?.some((x) => x.name === 'Fannie Hurst')).toBe(false);
		expect(z.related?.find((x) => x.href)?.name).toBe('Toni Morrison');
		expect(z.bibliography.some((w) => w.title === 'Spunk')).toBe(false);
		expect(z.places?.some((p) => p.place === 'Notasulga')).toBe(false);
		expect(z.lifeDates).toBe('1891–1960');
	});

	it('saves the published text for writers looked up before it was kept, asking nobody (spec 016)', async () => {
		await seed();
		const r = runner();
		for (let i = 0; i < 3; i++) {
			await r.run();
			r.tick(5 * 60_000);
		}
		await db.prepare('UPDATE author_detail SET published = NULL').run();
		const before = r.log.length;
		await r.run();
		expect(r.log.length).toBe(before);
		const row = await db
			.prepare(`SELECT published FROM author_detail WHERE author_id = 'a-hurston'`)
			.first<{ published: string }>();
		expect(JSON.parse(row!.published)).toEqual((await currentDocument()).authors['a-hurston']);
	});

	it('asks nothing again until a refresh is due', async () => {
		await seed();
		const r = runner();
		for (let i = 0; i < 3; i++) {
			await r.run();
			r.tick(5 * 60_000);
		}
		const before = r.log.length;
		r.tick(30 * 86_400_000);
		await r.run();
		expect(r.log.length).toBe(before);
	});
});

describe('surname', () => {
	it.each([
		['Zora Neale Hurston', 'Hurston'],
		['Alexandre Dumas (père)', 'Dumas'],
		['Joseph Seamon Cotter Sr.', 'Cotter'],
		['Omar ibn Said', 'Said']
	])('%s → %s', (name, expected) => expect(surname(name)).toBe(expected));
});
