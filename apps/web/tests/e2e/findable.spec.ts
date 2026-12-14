import { expect, test } from '@playwright/test';

/**
 * The everyday build isn't a public library, so nothing of spec 016 shows there: crawlers are turned
 * away as before, and pages carry no text or preview for them (FR-018, SC-006). The public build is
 * checked by `test:findable` (docs/DEPLOY.md).
 */
test('a library that isn’t public stays closed to crawlers', async ({ request, page }) => {
	const robots = await request.get('/robots.txt');
	expect(await robots.text()).toBe('User-agent: *\nDisallow: /\n');
	expect((await request.get('/sitemap.xml')).status()).toBe(404);

	for (const path of ['/', '/search', '/library/authors/nobody-here']) {
		const res = await request.get(path);
		expect(res.headers()['x-robots-tag'], path).toBe('noindex, nofollow');
		const html = await res.text();
		expect(html, path).not.toContain('page-text');
		expect(html, path).not.toContain('data-page');
		expect(html, path).not.toContain('%longshelf');
	}

	await page.goto('/');
	await expect(page.locator('h1').first()).toBeVisible();
});

test('a writer still opens by number on the owner’s library', async ({ page }) => {
	await page.goto('/?tab=authors');
	const link = page.locator('.writers a').first();
	const name = await link.locator('b').innerText();
	await link.click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});
