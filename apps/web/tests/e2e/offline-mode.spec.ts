import { expect, test, type Page } from '@playwright/test';

// Spec 006, quickstart.md: the quieter Download, the Downloaded tab, offline marking in shelves
// and search, and the cover stand-in. One browser context, sample library.
const DRACULA = '/book/bram-stoker_dracula';

async function controlled(page: Page) {
	await page.evaluate(() => navigator.serviceWorker.ready);
	await page.reload();
	await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}

const titles = (page: Page) =>
	page
		.locator('[role="tabpanel"] .title')
		.evaluateAll((els) => els.map((e) => (e.firstChild?.textContent ?? '').trim()));

test('download, the Downloaded tab, and offline marking', async ({ page, context }) => {
	// The service worker's first install precaches the app shell: slower under the parallel run.
	test.setTimeout(90_000);
	await page.goto(DRACULA);
	await controlled(page);

	// US3: one round icon beside Continue reading; ring, then tick; the tick's menu removes.
	const mark = page.getByRole('button', { name: /^Download Dracula/ });
	await expect(mark).toBeVisible();
	await mark.click();
	const kept = page.getByRole('button', { name: 'On this device. Options' });
	await expect(kept).toBeVisible({ timeout: 15_000 });
	await kept.click();
	await expect(page.getByText(/^On this device · /)).toBeVisible();
	await page.getByRole('button', { name: 'Remove from this device' }).click();
	await expect(page.getByRole('button', { name: /^Download Dracula/ })).toBeVisible();
	// And keep it for the rest of the test.
	await page.getByRole('button', { name: /^Download Dracula/ }).click();
	await expect(kept).toBeVisible({ timeout: 15_000 });

	// US1: the Downloaded tab is last, icon only, and lists it with its size.
	await page.goto('/library?tab=downloaded');
	const tabs = page.getByRole('tab');
	await expect(tabs.last()).toHaveAccessibleName('Downloaded');
	await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
	const mine = page.getByRole('list', { name: 'Books on this device' });
	await expect(mine.getByRole('link', { name: 'Dracula', exact: true })).toBeVisible();
	await expect(
		page.getByText(/^1 book · .+ on this device\. Most recently read first\./)
	).toBeVisible();
	await expect(page.getByRole('link', { name: 'Manage storage' })).toBeVisible();

	// US2: offline, the same books in the same order; the others say why they can't open.
	// Like reopening the installed app: it starts at Home and moves inside the app (spec 004 R8).
	await page.goto('/library?tab=all');
	const online = await titles(page);
	await context.setOffline(true);
	await page.goto('/');
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('link', { name: 'Library' })
		.click();
	await page.getByRole('tab', { name: 'All Books' }).click();
	await expect(page.getByRole('status').filter({ hasText: 'Offline.' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'See downloaded books' })).toBeVisible();
	expect(await titles(page)).toEqual(online);
	await expect(page.getByRole('link', { name: /^Dracula\s*\(on this device\)$/ })).toBeVisible();
	await expect(
		page.getByRole('link', { name: /^Frankenstein\s*\. Needs a connection$/ })
	).toBeVisible();

	// Search runs on the device: the rest need a connection, and still open their page.
	await page.getByRole('searchbox').first().fill('the');
	await page.getByRole('searchbox').first().press('Enter');
	const results = page.getByRole('list', { name: 'Search results' });
	await expect(results.getByText('Needs a connection').first()).toBeVisible();
	await results.getByRole('link').filter({ hasText: 'Needs a connection' }).first().click();
	await expect(page).toHaveURL(/\/book\//);

	// Back online, the marks go without a reload.
	await page.goBack();
	await expect(page.getByText('Needs a connection').first()).toBeVisible();
	await context.setOffline(false);
	await expect(page.getByText('Needs a connection')).toHaveCount(0);
});

test('a cover that can’t load shows its title and author, without moving', async ({ page }) => {
	await page.route('**/sample/covers/mary-shelley_frankenstein.jpg', (r) => r.abort());
	await page.goto('/library?tab=all');
	const tile = page.locator('.tile').filter({ hasText: 'Frankenstein' }).first();
	const binding = tile.locator('.bind');
	await expect(binding).toBeVisible();
	await expect(binding).toContainText('Frankenstein');
	await expect(binding).toContainText('Mary Shelley');
	const box = await tile.locator('.cover').first().boundingBox();
	expect(box!.height / box!.width).toBeCloseTo(1.5, 1);
});
