/**
 * Every outside request the lookups Worker makes goes through here (spec 007 FR-002, FR-003,
 * research R2): one at a time per source with a minimum gap, a per-run budget that keeps a run
 * inside the Free plan's 10 ms CPU, the app named in the User-Agent, and a pause after a 429 or
 * an outage.
 */

export type Source = 'openlibrary' | 'wikidata' | 'wikipedia' | 'commons';

const GAP_MS: Record<Source, number> = {
	openlibrary: 1000,
	wikidata: 1000,
	wikipedia: 200,
	commons: 200
};

/** About 0.85 ms CPU a request in the T001 spike, so 10 stays inside 10 ms. */
export const RUN_BUDGET = 10;

/** With no Retry-After, a resting source waits for the next run (every 5 minutes). */
const DEFAULT_REST_MS = 4 * 60_000;

export interface LookupCtx {
	db: D1Database;
	bucket: R2Bucket;
	/** Where a source can reach the deployment's owner: the repository URL by default. */
	contact: string;
	version: string;
	fetch: typeof fetch;
	now: () => number;
	sleep: (ms: number) => Promise<void>;
	budget: number;
	spent: number;
	last: Partial<Record<Source, number>>;
	/** Source to ISO time it rests until, mirrored in `lookup_state.paused`. */
	paused: Partial<Record<Source, string>>;
	/** Every URL requested this run, for the FR-002 test. */
	log?: string[];
}

/** A source is resting after a 429 or 5xx: leave the work queued, without counting a try. */
export class SourceResting extends Error {
	constructor(readonly source: Source) {
		super(`${source} is resting`);
	}
}

/** The run's request budget is spent: stop and continue next run. */
export class BudgetSpent extends Error {
	constructor() {
		super('request budget spent');
	}
}

export const userAgent = (ctx: Pick<LookupCtx, 'version' | 'contact'>) =>
	`Longshelf/${ctx.version} (+${ctx.contact})`;

export const budgetLeft = (ctx: LookupCtx) => ctx.budget - ctx.spent;

export function isResting(ctx: LookupCtx, source: Source) {
	const until = ctx.paused[source];
	return until !== undefined && Date.parse(until) > ctx.now();
}

export async function sourceFetch(
	source: Source,
	url: string,
	ctx: LookupCtx,
	accept = 'application/json'
): Promise<Response> {
	if (isResting(ctx, source)) throw new SourceResting(source);
	if (ctx.spent >= ctx.budget) throw new BudgetSpent();
	const wait = (ctx.last[source] ?? -Infinity) + GAP_MS[source] - ctx.now();
	if (wait > 0) await ctx.sleep(wait);
	ctx.spent++;
	ctx.last[source] = ctx.now();
	ctx.log?.push(url);
	const res = await ctx.fetch(url, {
		headers: { 'User-Agent': userAgent(ctx), 'Accept-Encoding': 'gzip', Accept: accept }
	});
	if (res.status === 429 || res.status >= 500) {
		console.warn(
			`${source} answered ${res.status} (Retry-After: ${res.headers.get('Retry-After') ?? 'none'}); resting`
		);
		await rest(ctx, source, restUntil(res.headers.get('Retry-After'), ctx.now()));
		throw new SourceResting(source);
	}
	return res;
}

function restUntil(retryAfter: string | null, now: number): number {
	if (retryAfter) {
		const seconds = Number(retryAfter);
		if (Number.isFinite(seconds)) return now + seconds * 1000;
		const date = Date.parse(retryAfter);
		if (Number.isFinite(date)) return date;
	}
	return now + DEFAULT_REST_MS;
}

async function rest(ctx: LookupCtx, source: Source, until: number) {
	ctx.paused[source] = new Date(until).toISOString();
	await ctx.db
		.prepare('UPDATE lookup_state SET paused = ? WHERE id = 1')
		.bind(JSON.stringify(ctx.paused))
		.run();
}
