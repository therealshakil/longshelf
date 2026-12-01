/**
 * Spec 008 amendment 2, T047 and T048: the public library's lookups against a local D1 and R2.
 * No request leaves the test: Wikidata and Wikipedia answer from fixtures/showcase.json, recorded
 * for Zora Neale Hurston and Israel Campbell on 2026-12-01.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DetailsDocumentSchema } from '@longshelf/shared/details';
import fixtures from '../../src/lib/server/lookups/fixtures/showcase.json' with { type: 'json' };
import { notHereReason } from '../../src/lib/server/lookups/publish.ts';
import { runShowcaseLookups, surname } from '../../src/lib/server/lookups/showcase-run.ts';
import { scanKey, type ShowcaseWriters } from '../../src/lib/server/lookups/showcase-writers.ts';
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
	'Zora Neale Hurston': {
		qid: 'Q220480',
		scans: [scanKey('Mules and men / by Zora Neale Hurston')]
	},
	'Israel Campbell': { qid: 'Q126183287', scans: [] },
	'Langston Hughes': { qid: 'Q188093', scans: [] }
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

	it('builds the page: long bio with its article and licence, places, related writers, reasons', async () => {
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
		expect(work("Jonah's Gourd Vine")?.reason).toBe('Free in the US by 2030');
		expect(work('Mules and Men')?.reason).toBe('A scan, waiting to be made readable');
		// FR-035: dated after her death (1960), so a reprint or collection: no reason.
		expect(work('Spunk')).toEqual({ title: 'Spunk', year: '1985' });
		expect(z.links?.map((l) => l.label)).toEqual([
			'Wikipedia',
			'Library of Congress',
			'Wikidata',
			'Project Gutenberg',
			'SNAC'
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

	it('rebuilds the page data on 1 January, so "Free in the US by" moves with the year', async () => {
		await seed();
		const r = runner();
		for (let i = 0; i < 3; i++) {
			await r.run();
			r.tick(5 * 60_000);
		}
		const poker = async () =>
			(await currentDocument()).authors['a-hurston'].bibliography.find((w) => w.title === 'Poker!');
		expect((await poker())?.reason).toBe('Free in the US by 2027');

		r.tick(Date.parse('2026-12-31T23:58:00Z') - Date.parse('2026-12-01T12:15:00Z'));
		const before = r.log.length;
		await r.run();
		expect((await poker())?.reason).toBe('Free in the US by 2027');

		r.tick(5 * 60_000);
		await r.run();
		expect(r.log.length).toBe(before);
		expect((await poker())?.reason).toBe('No free edition found yet');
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

describe('not here yet (FR-029)', () => {
	it.each([
		['1930', false, 'No free edition found yet'],
		['1931', false, 'Free in the US by 2027'],
		['1977', false, 'Free in the US by 2073'],
		['1978', false, 'Still in copyright'],
		[undefined, false, 'No free edition found yet'],
		['1935', true, 'A scan, waiting to be made readable']
	])('%s, scan %s: %s', (year, scan, reason) => {
		expect(notHereReason(year, scan, 2026)).toBe(reason);
	});

	it('moves with the calendar: a 1931 book is free in 2027', () => {
		expect(notHereReason('1931', false, 2027)).toBe('No free edition found yet');
	});

	it('gives no reason for a year after the writer died (amendment 3, FR-035)', () => {
		expect(notHereReason('1985', false, 2026, 1960)).toBeUndefined();
		expect(notHereReason('1960', false, 2026, 1960)).toBe('Free in the US by 2056');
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
