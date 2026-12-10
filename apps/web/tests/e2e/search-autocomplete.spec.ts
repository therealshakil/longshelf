import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const combobox = (page: import('@playwright/test').Page) =>
	page.getByRole('combobox', { name: 'Search' });
const listbox = (page: import('@playwright/test').Page) =>
	page.getByRole('listbox', { name: 'Search suggestions' });

test('stays quiet until two characters, then suggests writers and books and navigates directly', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/');

	const box = combobox(page);
	await box.click();
	await expect(listbox(page)).toHaveCount(0);

	await box.fill('a');
	await expect(listbox(page)).toHaveCount(0);

	await box.fill('austen');
	await expect(listbox(page)).toBeVisible();
	await expect(listbox(page).getByRole('group', { name: 'Writers' })).toBeVisible();
	await expect(listbox(page).getByRole('group', { name: 'Books' })).toBeVisible();

	// Keyboard traversal: ArrowDown highlights Jane Austen first, Enter opens her writer page.
	await box.press('ArrowDown');
	const writerOpt = listbox(page)
		.getByRole('option', { name: /Jane Austen/ })
		.first();
	await expect(writerOpt).toHaveAttribute('aria-selected', 'true');
	await box.press('Enter');
	await expect(page).toHaveURL(/\/library\/authors\/jane-austen/);
	await expect(listbox(page)).toHaveCount(0);

	// Direct book selection opens the book page.
	await combobox(page).fill('pride');
	await expect(listbox(page)).toBeVisible();
	await listbox(page)
		.getByRole('option', { name: /Pride and Prejudice/ })
		.click();
	await expect(page).toHaveURL(/\/book\/jane-austen_pride-and-prejudice/);
});

test('Escape closes while keeping text, Clear resets and keeps focus, empty state hides See all', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/');

	const box = combobox(page);
	await box.fill('war');
	await expect(listbox(page)).toBeVisible();

	await box.press('Escape');
	await expect(listbox(page)).toHaveCount(0);
	await expect(box).toHaveValue('war');

	// Clear button removes text and keeps focus in the input.
	await page.getByRole('button', { name: 'Clear search' }).click();
	await expect(box).toHaveValue('');
	await expect(box).toBeFocused();

	// Empty query >= 2 chars shows plain guidance with no "See all" option.
	await box.fill('xylophone');
	await expect(page.getByText('No writers or books match “xylophone”.')).toBeVisible();
	await expect(listbox(page)).toHaveCount(0);
});

test('phone opens a full-screen search sheet, stays blank under two chars, and closes with Cancel', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');

	const box = combobox(page);
	await box.click();
	const dialog = page.getByRole('dialog', { name: 'Search' });
	await expect(dialog).toBeVisible();
	await expect(listbox(page)).toHaveCount(0);

	await box.fill('bronte');
	await expect(listbox(page)).toBeVisible();
	await expect(
		listbox(page)
			.getByRole('group', { name: 'Writers' })
			.getByRole('option', { name: /Charlotte Brontë/ })
	).toBeVisible();
	await expect(
		listbox(page)
			.getByRole('group', { name: 'Books' })
			.getByRole('option', { name: /Jane Eyre/ })
	).toBeVisible();

	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(dialog).toHaveCount(0);
});

test('offline autocomplete runs locally and marks downloaded vs unavailable books', async ({
	page,
	context
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/book/bram-stoker_dracula');
	await page.getByRole('button', { name: /Download Dracula/ }).click();
	await expect(page.getByRole('button', { name: /On this device/ })).toBeVisible();

	await page.goto('/');
	await context.setOffline(true);

	const box = combobox(page);
	await box.fill('drac');
	await expect(listbox(page)).toBeVisible();
	await expect(page.getByText('Books on this device open now.')).toBeVisible();
	await expect(
		listbox(page).getByRole('option', { name: /Dracula.*On this device/ })
	).toBeVisible();

	await box.fill('frankenstein');
	await expect(
		listbox(page).getByRole('option', { name: /Frankenstein.*Needs a connection/ })
	).toBeVisible();

	await context.setOffline(false);
});

for (const [name, width, height] of [
	['phone', 390, 844],
	['desktop', 1280, 900]
] as const)
	for (const colorScheme of ['light', 'dark'] as const)
		test(`no axe violations or sideways scroll with suggestions open (${colorScheme}, ${name})`, async ({
			page
		}) => {
			await page.emulateMedia({ colorScheme });
			await page.setViewportSize({ width, height });
			await page.goto('/');

			const box = combobox(page);
			await box.click();
			await box.fill('austen');
			await expect(listbox(page)).toBeVisible();
			await box.press('ArrowDown');

			const axe = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
				.analyze();
			expect(axe.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
				width
			);
		});
