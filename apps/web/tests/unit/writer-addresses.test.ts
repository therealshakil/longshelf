/** Writers' named addresses on a local D1 (spec 016 T007, data-model.md). */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { addressBook, exceptions, findAddress } from '../../src/lib/server/pages/addresses.ts';
import { mirrorEnv } from './mirror-env.ts';

let env: Awaited<ReturnType<typeof mirrorEnv>>;
let uploads = 0;
beforeAll(async () => {
	env = await mirrorEnv();
}, 60_000);
afterAll(() => env?.dispose());
beforeEach(async () => {
	await env.reset();
});

/** An upload holding one book per writer, then the first page built after it. */
async function upload(writers: [id: string, name: string][]) {
	const db = env.store.db;
	await db.prepare('DELETE FROM book').run();
	await db.batch(
		writers.map(([id, name], i) =>
			db
				.prepare(
					`INSERT INTO book (id, metadata, metadata_hash, is_news, updated_at) VALUES (?, ?, 'x', 0, '2026-12-14')`
				)
				.bind(`b${i}`, JSON.stringify({ title: 'T', authors: [{ id, name, sort: name }] }))
		)
	);
	return addressBook(db, `catalogue-${++uploads}`);
}
const at = (slug: string) => findAddress(env.store.db, slug);

describe('writer addresses', () => {
	it('names every writer, and sends the old numbers on', async () => {
		const book = await upload([
			['9', 'Alexandre Dumas (père)'],
			['23', 'W. E. B. Du Bois']
		]);
		expect(book.get('9')?.slug).toBe('alexandre-dumas-pere');
		expect(await at('w-e-b-du-bois')).toEqual({ id: '23', slug: 'w-e-b-du-bois' });
		expect(await at('23')).toEqual({ id: '23', slug: 'w-e-b-du-bois' });
		expect(await at('nobody')).toBeNull();
		expect(exceptions(book)).toBeUndefined();
	});

	it('keeps the address when a writer comes back under a new number', async () => {
		await upload([['23', 'W. E. B. Du Bois']]);
		await upload([['80', 'W. E. B. Du Bois']]);
		expect(await at('w-e-b-du-bois')).toEqual({ id: '80', slug: 'w-e-b-du-bois' });
		expect(await at('23')).toEqual({ id: '80', slug: 'w-e-b-du-bois' });
	});

	it('sends a renamed writer’s old address to the new one, and back again', async () => {
		await upload([['50', 'William']]);
		await upload([['50', 'William Craft']]);
		expect(await at('william')).toEqual({ id: '50', slug: 'william-craft' });
		expect(await at('50')).toEqual({ id: '50', slug: 'william-craft' });
		await upload([['50', 'William']]);
		expect(await at('william-craft')).toEqual({ id: '50', slug: 'william' });
	});

	it('tells two writers with one name apart, and tells the app', async () => {
		await upload([['5', 'John Thompson']]);
		const book = await upload([
			['3', 'John Thompson'],
			['5', 'John Thompson']
		]);
		expect(book.get('5')?.slug).toBe('john-thompson');
		expect(book.get('3')?.slug).toBe('john-thompson-2');
		expect(exceptions(book)).toEqual({ '3': 'john-thompson-2' });
	});

	it('never gives a writer’s address to someone else who gets their number', async () => {
		await upload([
			['5', 'Ann Petry'],
			['6', 'Mary Prince']
		]);
		// Re-added under 7, while 5 now belongs to someone new.
		await upload([
			['5', 'Harriet Jacobs'],
			['7', 'Ann Petry'],
			['6', 'Mary Prince']
		]);
		expect(await at('ann-petry')).toEqual({ id: '7', slug: 'ann-petry' });
		expect(await at('5')).toEqual({ id: '7', slug: 'ann-petry' });
		expect(await at('harriet-jacobs')).toEqual({ id: '5', slug: 'harriet-jacobs' });
	});

	it('remembers a writer who leaves, and welcomes them back', async () => {
		await upload([
			['5', 'Ann Petry'],
			['6', 'Mary Prince']
		]);
		const without = await upload([['6', 'Mary Prince']]);
		expect(without.has('5')).toBe(false);
		expect([...without.keys()]).toEqual(['6']);
		await upload([
			['6', 'Mary Prince'],
			['9', 'Ann Petry']
		]);
		expect(await at('ann-petry')).toEqual({ id: '9', slug: 'ann-petry' });
	});

	it('gives a name with no Latin letters an address too', async () => {
		const book = await upload([['12', 'Пушкин']]);
		expect(book.get('12')?.slug).toBe('writer-12');
	});
});
