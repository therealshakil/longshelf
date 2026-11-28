import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * The full accessibility matrix (spec 002 SC-003). It runs only through `pnpm test:a11y`, before a
 * release, so everyday tests stay fast. Each feature's own spec keeps a quick axe check.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const READER = '/read/george-eliot_middlemarch';
const ROUTES = [
	'/',
	'/library',
	'/library?tab=authors',
	'/library?tab=genres',
	'/library?tab=collections',
	'/library?tab=news',
	'/library?tab=all',
	'/library?tab=downloaded',
	'/library/authors/jane-austen',
	'/library/shelf/collection/poetry-drama',
	'/book/george-eliot_middlemarch',
	'/book/no-such-book',
	'/search',
	'/search?q=war',
	'/search?q=xylophone',
	'/settings/ai',
	'/settings/storage',
	READER
];
// Spec 004: the book page and Storage once a book is on this device.
const DOWNLOAD = '/book/bram-stoker_dracula';
const WIDTHS = [
	[390, 844],
	[1440, 900]
] as const;
type Theme = 'light' | 'dark' | 'night';

async function violations(page: Page, route: string) {
	const axe = new AxeBuilder({ page }).withTags(TAGS);
	// The book's own text is publisher content inside foliate's frame.
	if (route === READER) axe.exclude('foliate-view');
	const { violations } = await axe.analyze();
	return violations.map(
		(v) => `${route}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`
	);
}

for (const [width, height] of WIDTHS)
	for (const theme of ['light', 'dark', 'night'] as Theme[])
		// Night is a reader setting, so only the reader has it.
		for (const route of theme === 'night' ? [READER] : ROUTES)
			test(`${route} at ${width} px, ${theme}`, async ({ page }) => {
				await page.setViewportSize({ width, height });
				await page.emulateMedia({
					colorScheme: theme === 'light' ? 'light' : 'dark',
					reducedMotion: 'reduce'
				});
				if (theme === 'night')
					await page.addInitScript(() =>
						localStorage.setItem('longshelf.reader.v1', JSON.stringify({ theme: 'night' }))
					);
				await page.goto(route);
				if (route === READER) {
					await page.waitForSelector('foliate-view', { state: 'attached' });
					await page.waitForTimeout(1000);
				}
				await expect(page.locator('main, [role="main"], foliate-view').first()).toBeAttached();
				expect(await violations(page, route)).toEqual([]);
			});

for (const [width, height] of WIDTHS)
	for (const theme of ['light', 'dark'] as const)
		test(`downloaded book and storage at ${width} px, ${theme}`, async ({ page, context }) => {
			test.setTimeout(90_000);
			await page.setViewportSize({ width, height });
			await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
			await page.goto(DOWNLOAD);
			await page.getByRole('button', { name: /^Download/ }).click();
			await expect(page.getByRole('button', { name: 'On this device. Options' })).toBeVisible({
				timeout: 15_000
			});
			const found = await violations(page, DOWNLOAD);
			// Spec 006: the tick's menu, the Downloaded tab, and offline shelves and search.
			await page.getByRole('button', { name: 'On this device. Options' }).click();
			await expect(page.getByRole('button', { name: 'Remove from this device' })).toBeVisible();
			found.push(...(await violations(page, `${DOWNLOAD} (menu)`)));
			await page.goto('/settings/storage');
			await expect(page.getByText('Dracula').first()).toBeVisible();
			found.push(...(await violations(page, '/settings/storage')));
			await page.goto('/library?tab=downloaded');
			await expect(page.getByRole('list', { name: 'Books on this device' })).toBeVisible();
			found.push(...(await violations(page, '/library?tab=downloaded')));
			await page.goto('/library?tab=all');
			await context.setOffline(true);
			await expect(page.getByText('Needs a connection').first()).toBeVisible();
			found.push(...(await violations(page, '/library?tab=all (offline)')));
			await page.getByRole('searchbox').first().fill('war');
			await page.getByRole('searchbox').first().press('Enter');
			await expect(page.getByRole('list', { name: 'Search results' })).toBeVisible();
			found.push(...(await violations(page, '/search?q=war (offline)')));
			await context.setOffline(false);
			expect(found).toEqual([]);
		});

for (const theme of ['light', 'dark'] as const)
	test(`catalogue pages, ${theme}`, async ({ page }) => {
		test.setTimeout(240_000); // one scan per catalogue page
		await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
		await page.goto('/design/about');
		const hrefs = await page
			.getByRole('navigation', { name: 'Design catalogue' })
			.locator('a[href*="design/"]')
			.evaluateAll((links) => [
				...new Set(links.map((a) => new URL((a as HTMLAnchorElement).href).pathname))
			]);
		expect(hrefs.length).toBeGreaterThan(20);
		const found: string[] = [];
		for (const href of hrefs) {
			await page.goto(href);
			found.push(...(await violations(page, href)));
		}
		expect(found).toEqual([]);
	});
