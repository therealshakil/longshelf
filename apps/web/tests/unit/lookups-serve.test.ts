/** Spec 006 T022, T031, T032: the details routes, Settings status and the off switch. */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DetailsStatusSchema } from '@longshelf/shared/details';
import { allowed } from '../../src/lib/server/mirror/gate.ts';
import {
	detailsStatus,
	serveDetails,
	servePortrait,
	setEnabled
} from '../../src/lib/server/lookups/serve.ts';
import { mirrorEnv } from './mirror-env.ts';
import { runner, seed } from './lookups-fixtures.ts';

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

const req = (headers: Record<string, string> = {}) => new Request('http://localhost/', { headers });
const filled = async () => {
	await seed(db);
	await runner(db, bucket).untilEmpty();
};

describe('GET /api/details', () => {
	it('is 404 before the first document', async () => {
		expect((await serveDetails({ db, bucket }, req())).status).toBe(404);
	});

	it('streams the current document with an ETag, then 304', async () => {
		await filled();
		const res = await serveDetails({ db, bucket }, req());
		expect(res.status).toBe(200);
		expect(res.headers.get('cache-control')).toBe('private, no-cache');
		const etag = res.headers.get('etag')!;
		expect((await res.json()).version).toBe(1);
		expect((await serveDetails({ db, bucket }, req({ 'if-none-match': etag }))).status).toBe(304);
	});

	it('sits behind the same sign-in as the rest of /api', () => {
		for (const path of ['/api/details', '/api/details/status', '/api/portraits/x'])
			expect(allowed(path, null, false)).toBe(false);
		expect(allowed('/api/details/enabled', { kind: 'cli' } as never, false)).toBe(false);
	});
});

describe('GET /api/portraits/<sha>', () => {
	it('serves a stored photo for a year, and refuses anything else', async () => {
		await filled();
		const row = await db
			.prepare(`SELECT photo_sha256 FROM author_detail WHERE author_id = 'a-austen'`)
			.first<{ photo_sha256: string }>();
		const res = await servePortrait({ db, bucket }, row!.photo_sha256);
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toBe('image/jpeg');
		expect(res.headers.get('cache-control')).toBe('private, max-age=31536000, immutable');
		expect((await servePortrait({ db, bucket }, 'a'.repeat(64))).status).toBe(404);
		expect((await servePortrait({ db, bucket }, '../details')).status).toBe(400);
	});
});

describe('Settings status', () => {
	it('counts authors, books waiting and resting sources', async () => {
		await seed(db);
		const before = DetailsStatusSchema.parse(await detailsStatus(db));
		expect(before).toMatchObject({ enabled: true, authorsWithDetails: 0, authorsTotal: 5 });
		await runner(db, bucket).untilEmpty();
		await db
			.prepare(`UPDATE lookup_state SET paused = ?`)
			.bind(JSON.stringify({ wikidata: '2999-01-01T00:00:00Z', commons: '2000-01-01T00:00:00Z' }))
			.run();
		expect(await detailsStatus(db)).toMatchObject({
			authorsWithDetails: 4,
			booksWaiting: 0,
			resting: ['wikidata']
		});
	});
});

describe('the off switch', () => {
	it('off removes every fetched detail and photo; on refills', async () => {
		await filled();
		const off = await setEnabled({ db, bucket }, false);
		// The three fixture photos share their bytes, so one object is stored.
		expect(off).toEqual({ enabled: false, removed: { authors: 4, photos: 1 } });
		expect((await serveDetails({ db, bucket }, req())).status).toBe(404);
		for (const table of ['work_detail', 'author_detail', 'lookup_queue']) {
			const n = await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>();
			expect(n?.n, table).toBe(0);
		}
		expect((await bucket.list({ prefix: 'portrait/' })).objects).toEqual([]);
		expect((await bucket.list({ prefix: 'details/' })).objects).toEqual([]);

		expect(await setEnabled({ db, bucket }, true)).toEqual({ enabled: true });
		await runner(db, bucket).untilEmpty();
		expect((await serveDetails({ db, bucket }, req())).status).toBe(200);
	});
});
