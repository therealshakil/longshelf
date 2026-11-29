import { describe, expect, it } from 'vitest';
import { BudgetSpent, sourceFetch, SourceResting, type LookupCtx } from './http.ts';

function ctx(responses: Response[], budget = 10) {
	const calls: { url: string; headers: Record<string, string> }[] = [];
	const writes: unknown[][] = [];
	let clock = Date.parse('2026-11-29T12:00:00Z');
	const c: LookupCtx = {
		db: {
			prepare: () => ({
				bind: (...args: unknown[]) => ({ run: async () => writes.push(args) })
			})
		} as unknown as D1Database,
		bucket: {} as R2Bucket,
		contact: 'https://github.com/therealshakil/longshelf',
		version: '1.0',
		fetch: (async (url: string, init: RequestInit) => {
			calls.push({ url, headers: init.headers as Record<string, string> });
			return responses.shift() ?? new Response('{}');
		}) as typeof fetch,
		now: () => clock,
		sleep: async (ms) => {
			clock += ms;
		},
		budget,
		spent: 0,
		last: {},
		paused: {}
	};
	return { c, calls, writes, clock: () => clock };
}

describe('sourceFetch', () => {
	it('names the app and its contact', async () => {
		const { c, calls } = ctx([]);
		await sourceFetch('openlibrary', 'https://openlibrary.org/search.json?isbn=1', c);
		expect(calls[0].headers['User-Agent']).toBe(
			'Longshelf/1.0 (+https://github.com/therealshakil/longshelf)'
		);
		expect(calls[0].headers['Accept-Encoding']).toBe('gzip');
	});

	it('keeps a second between Open Library requests', async () => {
		const { c, clock } = ctx([]);
		const start = clock();
		await sourceFetch('openlibrary', 'https://openlibrary.org/a', c);
		await sourceFetch('openlibrary', 'https://openlibrary.org/b', c);
		expect(clock() - start).toBe(1000);
	});

	it('stops at the run budget', async () => {
		const { c, calls } = ctx([], 2);
		await sourceFetch('wikipedia', 'https://en.wikipedia.org/a', c);
		await sourceFetch('wikipedia', 'https://en.wikipedia.org/b', c);
		await expect(sourceFetch('wikipedia', 'https://en.wikipedia.org/c', c)).rejects.toThrow(
			BudgetSpent
		);
		expect(calls).toHaveLength(2);
	});

	it('rests a source after a 429, until Retry-After, and records it', async () => {
		const { c, calls, writes, clock } = ctx([
			new Response('', { status: 429, headers: { 'Retry-After': '120' } })
		]);
		await expect(sourceFetch('wikidata', 'https://query.wikidata.org/a', c)).rejects.toThrow(
			SourceResting
		);
		expect(c.paused.wikidata).toBe(new Date(clock() + 120_000).toISOString());
		expect(JSON.parse(writes[0][0] as string)).toEqual(c.paused);
		await expect(sourceFetch('wikidata', 'https://query.wikidata.org/b', c)).rejects.toThrow(
			SourceResting
		);
		expect(calls).toHaveLength(1);
	});

	it('rests until the next run after a 5xx with no Retry-After', async () => {
		const { c, clock } = ctx([new Response('', { status: 503 })]);
		await expect(sourceFetch('commons', 'https://commons.wikimedia.org/a', c)).rejects.toThrow(
			SourceResting
		);
		expect(Date.parse(c.paused.commons!) - clock()).toBe(4 * 60_000);
	});
});
