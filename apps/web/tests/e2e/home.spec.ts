import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Spec 011: the Library is home. Reading leads, then the tabs; Books is the one shelf.
test.describe('Front page', () => {
	test('Reading shows three books in progress, each row one link to the reader', async ({
		page
	}) => {
		await page.goto('/', { waitUntil: 'networkidle' }); // "N more" needs the page's script
		const rows = page.locator('section.reading li');
		await expect(rows).toHaveCount(3);
		for (const row of await rows.all()) await expect(row.getByRole('link')).toHaveCount(1);
		await expect(page.getByRole('link', { name: 'Middlemarch, 47%; Kobo at 49%' })).toBeVisible();
		await page.getByRole('button', { name: /more$/ }).click();
		await expect(rows).toHaveCount(4);
		await rows.filter({ hasText: 'Anna Karenina' }).getByRole('link').click();
		await expect(page).toHaveURL(/\/read\/leo-tolstoy_anna-karenina/);
	});

	test('order: Reading, then the tabs with Books open', async ({ page }) => {
		await page.goto('/');
		const reading = await page.locator('#reading-h').boundingBox();
		const tabs = await page.getByRole('tablist').boundingBox();
		expect(reading!.y).toBeLessThan(tabs!.y);
		await expect(page.getByRole('tab', { name: 'Books' })).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('link', { name: 'Home' })).toHaveCount(0);
	});

	test('the shelf order and view are remembered on this device', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.getByText('Title', { exact: true }).click();
		await page.getByTitle('List').click();
		await page.reload({ waitUntil: 'networkidle' });
		await expect(page.getByRole('radio', { name: 'Title' })).toBeChecked();
		await expect(page.getByRole('radio', { name: 'List' })).toBeChecked();
	});

	test('deep in the shelf, the corner button returns to the tabs', async ({ page }) => {
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.mouse.wheel(0, 4000);
		const back = page.getByRole('button', { name: 'Back to the top of the books' });
		await back.click();
		await expect(page.getByRole('tab', { name: 'Books' })).toBeFocused();
		expect(
			await page.getByRole('tablist').evaluate((e) => e.getBoundingClientRect().top)
		).toBeLessThan(50);
	});

	test('on a phone, nothing scrolls sideways', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			390
		);
	});

	for (const colorScheme of ['light', 'dark'] as const)
		for (const width of [390, 1440])
			test(`no axe violations (${colorScheme}, ${width}px)`, async ({ page }) => {
				await page.setViewportSize({ width, height: 900 });
				await page.emulateMedia({ colorScheme });
				await page.goto('/');
				const results = await new AxeBuilder({ page })
					.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
					.analyze();
				expect(results.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
			});
});
