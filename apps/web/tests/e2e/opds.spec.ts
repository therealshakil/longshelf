import { expect, test } from '@playwright/test';

// Spec 009 FR-012, T022: the everyday e2e build isn't a public library, so it serves no feed. The
// feed itself is tested against a local D1 (tests/unit/opds-*.test.ts) and on a real public
// library with `pnpm --filter web test:opds <url>`.
const PATHS = [
	'/opds',
	'/opds/new',
	'/opds/authors',
	'/opds/authors/1',
	'/opds/genres',
	'/opds/genres/fiction',
	'/opds/collections',
	'/opds/collections/x',
	'/opds/search?q=a',
	'/opds/opensearch.xml'
];

test('a library that isn’t public serves no feed', async ({ request }) => {
	for (const path of PATHS) {
		const res = await request.get(path);
		expect(res.status(), path).toBe(404);
		expect(await res.text(), path).not.toContain('<feed');
	}
});

// Amendment 1: the page about the feed and the footer link to it are public-only too.
test('a library that isn’t public has no feed page or footer link', async ({ page }) => {
	await page.goto('/opds-feed');
	await expect(page.getByRole('heading', { name: 'Read on your e-reader' })).toHaveCount(0);
	await page.goto('/library');
	await expect(page.getByRole('contentinfo')).toBeVisible();
	await expect(page.getByRole('contentinfo').getByRole('link', { name: 'E-readers' })).toHaveCount(
		0
	);
	await expect(page.locator('link[rel="alternate"][href="/opds"]')).toHaveCount(0);
});

// Spec 008 FR-013: the takedown page is for public libraries with an address to write to.
test('a library that isn’t public has no takedown page or footer link', async ({ page }) => {
	await page.goto('/takedown');
	await expect(page.getByRole('heading', { name: 'Ask for a book to be taken down' })).toHaveCount(
		0
	);
	await page.goto('/library');
	await expect(page.getByRole('contentinfo')).toBeVisible();
	await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Takedown' })).toHaveCount(
		0
	);
});
