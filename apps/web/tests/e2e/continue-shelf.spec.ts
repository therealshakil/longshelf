import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Spec 011 amendment 1 (T016): a public library's Continue reading, as a shelf of covers.
// The e2e build is the owner's sample library, so the shelf is checked on its catalogue page.
test.describe('Continue reading shelf', () => {
	test('one link per book, named with title, author and place; nothing to expand', async ({
		page
	}) => {
		await page.goto('/design/continue-shelf', { waitUntil: 'networkidle' });
		const shelf = page.getByRole('region', { name: 'Continue reading' });
		await expect(shelf.getByRole('heading', { name: 'Continue reading' })).toBeVisible();
		const books = shelf.getByRole('listitem');
		await expect(books).toHaveCount(5);
		for (const book of await books.all()) {
			const link = book.getByRole('link');
			await expect(link).toHaveCount(1);
			await expect(link).toHaveAccessibleName(/^.+, \d+%$/);
			await expect(link).toHaveAttribute('href', /\/read\//);
		}
		await expect(shelf.getByText('Kept on this device.')).toBeVisible();
		await expect(shelf.getByRole('button')).toHaveCount(0);
	});

	test('the whole cover is the link, and the shelf scrolls sideways on a phone', async ({
		page
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/design/continue-shelf', { waitUntil: 'networkidle' });
		const shelf = page.getByRole('region', { name: 'Continue reading' });
		const list = shelf.getByRole('list');
		expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
		// Nothing outside the shelf scrolls sideways.
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			390
		);
		const first = shelf.getByRole('listitem').first();
		const cover = await first.locator('.cover').first().boundingBox();
		await page.mouse.click(cover!.x + cover!.width / 2, cover!.y + cover!.height / 2);
		await expect(page).toHaveURL(/\/read\//);
	});

	for (const theme of ['light', 'dark'] as const)
		test(`passes axe, ${theme}`, async ({ page }) => {
			await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
			await page.goto('/design/continue-shelf', { waitUntil: 'networkidle' });
			await expect(page.getByRole('region', { name: 'Continue reading' })).toBeVisible();
			const { violations } = await new AxeBuilder({ page })
				.include('section.continue')
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
				.analyze();
			expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
		});
});
