import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The wrangler configs, with their whole-line comments taken out (they're JSONC). */
const config = (name: string) =>
	JSON.parse(
		readFileSync(join(import.meta.dirname, '../..', name), 'utf8').replace(/^\s*\/\/.*$/gm, '')
	) as {
		vars?: Record<string, string>;
		ai?: unknown;
		routes: { pattern: string }[];
		d1_databases: { database_name: string }[];
		r2_buckets: { bucket_name: string }[];
		previews?: { vars?: Record<string, string> };
	};

describe('deployment configs (spec 008 R4, R6)', () => {
	const priv = config('wrangler.jsonc');
	const pub = config('wrangler.showcase.jsonc');

	it('never opens reading on the private library', () => {
		expect(priv.vars?.PUBLIC_READING).toBeUndefined();
		expect(priv.previews?.vars?.PUBLIC_READING).toBeUndefined();
	});

	it('opens reading on the showcase with exactly "1", and has no AI', () => {
		expect(pub.vars?.PUBLIC_READING).toBe('1');
		expect(pub.ai).toBeUndefined();
	});

	it("binds the public library's lookups Worker to its own database and storage only (A2-1)", () => {
		const lookups = config('wrangler.lookups-showcase.jsonc');
		const priv7 = config('wrangler.lookups.jsonc');
		expect(lookups.d1_databases.map((d) => d.database_name)).toEqual([
			pub.d1_databases[0].database_name
		]);
		expect(lookups.r2_buckets.map((b) => b.bucket_name)).toEqual([pub.r2_buckets[0].bucket_name]);
		expect(lookups.d1_databases[0].database_name).not.toBe(priv7.d1_databases[0].database_name);
		expect(lookups.routes).toBeUndefined();
	});

	it('keeps the two apart: own address, database and storage', () => {
		expect(pub.routes[0].pattern).toBe('diaspora.longshelf.org');
		expect(pub.routes[0].pattern).not.toBe(priv.routes[0].pattern);
		expect(pub.d1_databases[0].database_name).not.toBe(priv.d1_databases[0].database_name);
		expect(pub.r2_buckets[0].bucket_name).not.toBe(priv.r2_buckets[0].bucket_name);
	});
});
