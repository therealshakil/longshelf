import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { MirrorCatalog } from '@longshelf/shared/library/catalog';

// Spec 007 T026, T029, T033 (on demand: `pnpm test:e2e:mirror`): a mirror build seeded with the
// test library and a details document for Bram Stoker, written straight into the local D1 and
// R2 as the lookups Worker would. Nothing here calls an outside source.
const ROOT = join(import.meta.dirname, '../../../..');
const WEB = join(ROOT, 'apps/web');
const LIBRARY = join(ROOT, 'packages/sync-cli/test/fixtures/library');
const PHOTO = join(WEB, 'src/lib/server/lookups/fixtures/portrait.jpg');

test.describe.configure({ mode: 'serial' });

const wrangler = (...args: string[]) =>
	execFileSync('pnpm', ['exec', 'wrangler', ...args], { cwd: WEB, encoding: 'utf8' });
const sha256 = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');

let stoker: string;
let dracula: string;
let melville: string;

test.beforeAll(async ({ request }) => {
	const url = test.info().project.use.baseURL!;
	execFileSync(
		process.execPath,
		[join(ROOT, 'packages/sync-cli/src/main.ts'), 'library', '--library', LIBRARY, '--yes'],
		{
			encoding: 'utf8',
			env: {
				...process.env,
				XDG_CONFIG_HOME: mkdtempSync(join(tmpdir(), 'longshelf-e2e-')),
				LONGSHELF_URL: url,
				LONGSHELF_CLIENT_ID: 'local',
				LONGSHELF_CLIENT_SECRET: 'local'
			}
		}
	);
	const catalog = (await (await request.get('/api/catalog')).json()) as MirrorCatalog;
	const book = (title: string) => catalog.books.find((b) => b.title.startsWith(title))!;
	dracula = book('Dracula').id;
	stoker = book('Dracula').authors[0].id;
	melville = book('Moby Dick').authors[0].id;
	expect(book('Dracula').isbn).toBe('9780141439846');

	const photo = readFileSync(PHOTO);
	const photoSha = sha256(photo);
	const doc = {
		version: 1,
		builtAt: '2026-11-29T12:00:00.000Z',
		authors: {
			[stoker]: {
				lifeDates: '1847–1912 · Irish novelist',
				bio: {
					text: 'Abraham Stoker was an Irish novelist who is best known for writing the 1897 Gothic horror novel Dracula.',
					source: 'https://en.wikipedia.org/wiki/Bram_Stoker'
				},
				portrait: {
					url: `/api/portraits/${photoSha}`,
					credit: 'Unknown photographer',
					licence: 'Public domain',
					source: 'https://commons.wikimedia.org/wiki/File:Bram_Stoker_1906.jpg',
					alt: 'Portrait of Bram Stoker'
				},
				bibliography: [
					{ title: 'Dracula', year: '1897' },
					{ title: 'The Jewel of Seven Stars', year: '1903' }
				]
			}
		},
		works: { [dracula]: { firstYear: '1897' } }
	};
	const json = JSON.stringify(doc);
	const docSha = sha256(json);
	const dir = mkdtempSync(join(tmpdir(), 'longshelf-details-'));
	writeFileSync(join(dir, 'details.json'), json);
	wrangler(
		'r2',
		'object',
		'put',
		`longshelf/details/${docSha}`,
		'--local',
		'--file',
		join(dir, 'details.json'),
		'--content-type',
		'application/json'
	);
	wrangler(
		'r2',
		'object',
		'put',
		`longshelf/portrait/${photoSha}`,
		'--local',
		'--file',
		PHOTO,
		'--content-type',
		'image/jpeg'
	);
	wrangler(
		'd1',
		'execute',
		'longshelf',
		'--local',
		'--command',
		`UPDATE lookup_state SET enabled = 1, details_sha256 = '${docSha}', last_run_at = '${new Date().toISOString()}';
		INSERT OR REPLACE INTO author_detail (author_id, state, photo_sha256, details, fetched_at)
		VALUES ('${stoker}', 'matched', '${photoSha}', '{}', '2026-11-29T12:00:00Z');`
	);
});

const axe = async (page: Page) =>
	(
		await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
			.analyze()
	).violations.map((v) => `${v.id} (${v.nodes.length})`);

/** Every request the page makes, so SC-005 can check none leaves the app. */
function requests(page: Page) {
	const hosts = new Set<string>();
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	return hosts;
}

test('an author with details shows them, each with its source, and nothing leaves the app', async ({
	page
}) => {
	const hosts = requests(page);
	await page.goto(`/library/authors/${stoker}`);
	await expect(page.getByText('1847–1912 · Irish novelist')).toBeVisible();
	await expect(page.getByText(/best known for writing the 1897 Gothic horror novel/)).toBeVisible();
	await expect(page.getByRole('img', { name: 'Portrait of Bram Stoker' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Public domain' })).toBeVisible();
	await expect(page.getByText('Biography from Wikipedia, CC BY-SA 4.0')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Notable works' })).toBeVisible();
	await expect(page.getByText('The Jewel of Seven Stars')).toBeVisible();
	expect([...hosts]).toEqual([new URL(page.url()).host]);
	expect(await axe(page)).toEqual([]);
});

test('an author without details shows their books and no empty boxes', async ({ page }) => {
	await page.goto(`/library/authors/${melville}`);
	await expect(page.getByRole('heading', { name: /^Books here/ })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Notable works' })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Read more' })).toHaveCount(0);
	await expect(page.locator('.bio, .life b')).toHaveCount(0);
	expect(await axe(page)).toEqual([]);
});

test('a reprint shows both years; a book with one year shows one', async ({ page }) => {
	await page.goto(`/book/${dracula}`);
	await expect(
		page.getByText('First published 1897 · This edition 1995 · English · EPUB')
	).toBeVisible();
	expect(await axe(page)).toEqual([]);
	await page.goto('/library?tab=all');
	await page.getByRole('link', { name: 'Moby Dick; Or, The Whale', exact: true }).click();
	await expect(page.getByText('Published 2001 · English · EPUB')).toBeVisible();
});

test('the details stay offline', async ({ page, context }) => {
	await page.goto(`/library/authors/${stoker}`);
	await page.evaluate(() => navigator.serviceWorker.ready);
	// The first load installs the worker; the second goes through it and fills the caches.
	const viaWorker = page.waitForResponse(
		(r) => r.url().endsWith('/api/details') && r.fromServiceWorker()
	);
	await page.reload({ waitUntil: 'networkidle' });
	await viaWorker;
	await expect(page.getByText('1847–1912 · Irish novelist')).toBeVisible();
	await page.close();

	await context.setOffline(true);
	const reopened = await context.newPage();
	await reopened.goto(`/library/authors/${stoker}`);
	await expect(reopened.getByText('1847–1912 · Irish novelist')).toBeVisible();
	await expect(reopened.getByRole('img', { name: 'Portrait of Bram Stoker' })).toBeVisible();
	await context.setOffline(false);
});

test('Settings shows the service, and turning it off removes the details', async ({ page }) => {
	await page.goto('/settings/ai');
	await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
	await expect(page.getByText(/^1 of \d+ authors have details/)).toBeVisible();
	await expect(page.getByText(/^Last checked /)).toBeVisible();
	const toggle = page.getByRole('switch', { name: 'Look up author details' });
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	expect(await axe(page)).toEqual([]);

	await toggle.click();
	await expect(page.getByText('Turn off author details?')).toBeFocused();
	await page.getByRole('button', { name: 'Keep on' }).click();
	await expect(toggle).toHaveAttribute('aria-checked', 'true');

	await toggle.click();
	await page.getByRole('button', { name: 'Turn off' }).click();
	await expect(page.getByText('Author details are off.')).toBeVisible();
	expect((await page.request.get('/api/details')).status()).toBe(404);

	await page.goto(`/library/authors/${stoker}`);
	await expect(page.getByRole('heading', { name: /^Books here/ })).toBeVisible();
	await expect(page.getByText('1847–1912 · Irish novelist')).toHaveCount(0);
});
