import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { printBook } from './print-book.ts';

// Spec 013: your page where the book lists its print edition's, your location everywhere else.
const MIDDLEMARCH = '/read/george-eliot_middlemarch';

const line = (page: Page) => page.getByRole('button', { name: /, go to (page|location)$/ });
const said = async (page: Page) =>
	(await line(page).textContent())!
		.replace(/\s+/g, ' ')
		.replace(/, go to .*/, '')
		.trim();
const number = async (page: Page) =>
	Number((await said(page)).match(/[\d,]+/)![0].replace(',', ''));

async function openBook(page: Page, path = MIDDLEMARCH) {
	await page.goto(path);
	await expect(line(page)).toBeVisible({ timeout: 20_000 });
}

async function tapMiddle(page: Page) {
	const { width, height } = page.viewportSize()!;
	await page.mouse.click(width / 2, height / 2);
}

async function goTo(page: Page, typed: string) {
	await line(page).click();
	const field = page.getByRole('textbox', { name: /^Go to/ });
	await expect(field).toBeFocused();
	await field.fill(typed);
	await page.keyboard.press('Enter');
}

async function saveSettings(page: Page, settings: object) {
	await page.addInitScript(
		(s) => localStorage.setItem('longshelf.reader.v1', JSON.stringify(s)),
		settings
	);
}

/** Contents' numbers, by chapter, once they're worked out. */
async function contentsNumbers(page: Page) {
	await page.getByRole('button', { name: 'Contents' }).click();
	const nav = page.getByRole('navigation', { name: 'Chapters' });
	// They fill in from the top; every Middlemarch entry has one.
	await expect(nav.locator('.number')).toHaveCount(await nav.getByRole('button').count());
	const all = await nav.locator('.number').allTextContents();
	return all.map((t) => Number(t.replace(',', '')));
}

const axe = async (page: Page) =>
	(
		await new AxeBuilder({ page })
			.exclude('foliate-view')
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
			.analyze()
	).violations.map((v) => `${v.id} (${v.nodes.length})`);

test.describe('Reader progress, by location', () => {
	for (const width of [320, 360, 1280])
		test(`one line says where you are at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 780 });
			await openBook(page);
			expect(await said(page)).toMatch(/^Location [\d,]+ of [\d,]+$/);
			const bottom = page.locator('footer.bottom');
			await expect(bottom).not.toContainText(/%|min|Kobo|Story/);
			expect((await bottom.boundingBox())!.height).toBeLessThanOrEqual(80); // spec 014 FR-003
			const box = (await line(page).boundingBox())!;
			expect(box.height).toBeGreaterThanOrEqual(44);
			expect(await line(page).evaluate((b) => b.scrollWidth <= b.clientWidth)).toBe(true);
			// The chapter is in the header at every width (FR-008).
			await expect(page.locator('header.top .chapter')).toHaveText('Chapter 40');
			expect(
				await page.locator('header.top .chapter').evaluate((c) => c.scrollWidth <= c.clientWidth)
			).toBe(true);
		});

	test('turns left go down by one each turn, and nothing shows in Scroll', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		await goTo(page, '200');
		await page.keyboard.press('ArrowRight'); // The way back stays; reload to see turns left.
		await page.waitForTimeout(800);
		await page.reload();
		const left = page.locator('footer .left');
		await expect(left).toHaveText(/^\d+ turns? left in chapter$|^End of chapter$/);
		const count = async () => Number((await left.textContent())!.match(/\d+/)?.[0] ?? 0);
		for (let i = 0, before = await count(); i < 4 && before > 0; i++, before--) {
			await page.keyboard.press('ArrowRight');
			await expect.poll(count).toBe(before - 1);
			await page.waitForTimeout(200); // the engine drops a key while a turn settles
		}
		await page.getByRole('button', { name: 'Text settings' }).click();
		await page.getByText('Scroll', { exact: true }).click();
		await expect(left).toHaveCount(0);
	});

	test('a book counts the same at any width and text size (SC-003)', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const phone = await contentsNumbers(page);
		await saveSettings(page, { size: 30, font: 'dyslexic' });
		await page.setViewportSize({ width: 1280, height: 800 });
		await openBook(page);
		expect(await contentsNumbers(page)).toEqual(phone);
		expect(phone).toEqual([...phone].sort((a, b) => a - b));
	});

	test('Contents lands on the number it shows (SC-004)', async ({ page }) => {
		await openBook(page);
		const numbers = await contentsNumbers(page);
		const nav = page.getByRole('navigation', { name: 'Chapters' });
		await expect(page.getByRole('dialog', { name: 'Contents' })).toContainText(/[\d,]+ locations/);
		for (const row of [12, 40]) {
			const button = nav
				.getByRole('button')
				.filter({ has: page.locator('.number') })
				.nth(row);
			await button.click();
			await expect
				.poll(async () => Math.abs((await number(page)) - numbers[row]))
				.toBeLessThanOrEqual(1);
			await page.getByRole('button', { name: 'Contents' }).click();
		}
	});

	test('Go to lands on the location asked for, and Back returns (FR-012)', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(500);
		const before = await said(page);
		const at = () =>
			page.evaluate(
				() =>
					(document.querySelector('foliate-view') as unknown as { lastLocation: { cfi: string } })
						.lastLocation.cfi
			);
		const cfi = await at();
		await goTo(page, '412');
		await expect(line(page)).toBeFocused();
		await expect.poll(() => said(page)).toMatch(/^Location 412/);
		await page.waitForTimeout(800); // the fonts reflow the page; the number asked for stays
		expect(await said(page)).toMatch(/^Location 412/);
		const back = page.getByRole('button', { name: /^Back to location [\d,]+$/ });
		// On a narrow phone the total gives way to the way back.
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
		).toBe(true);
		await page.keyboard.press('ArrowRight');
		await expect(back).toBeVisible();
		await back.click(); // straight after a turn, when the engine would drop it
		await expect(back).toHaveCount(0);
		await expect.poll(() => said(page)).toBe(before);
		await expect.poll(at).toBe(cfi); // once the chapter's fonts have loaded
	});

	test('Go to stays in the book, and leaves you be when it can’t', async ({ page }) => {
		await openBook(page);
		const start = await said(page);
		const box = page.getByRole('dialog', { name: 'Go to location' });
		for (const typed of ['', 'somewhere']) {
			await goTo(page, typed);
			await expect(box).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(box).toHaveCount(0);
		}
		await expect(line(page)).toBeFocused();
		expect(await said(page)).toBe(start);
		await line(page).click();
		await tapMiddle(page);
		await expect(box).toHaveCount(0);
		await expect(page.locator('footer.bottom')).not.toHaveClass(/\boff\b/);
		await goTo(page, '99999');
		await expect.poll(() => said(page)).toMatch(/^Location ([\d,]+) of \1$/);
	});

	test('Escape hides and shows the bars, but closes a sheet first (FR-010)', async ({ page }) => {
		await openBook(page);
		const bottom = page.locator('footer.bottom');
		await page.keyboard.press('Escape');
		await expect(bottom).toHaveClass(/\boff\b/);
		await page.keyboard.press('Escape');
		await expect(bottom).not.toHaveClass(/\boff\b/);
		await page.getByRole('button', { name: 'Contents' }).click();
		const sheet = page.getByRole('dialog', { name: 'Contents' });
		await expect(sheet).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(sheet).toHaveCount(0);
		await expect(bottom).not.toHaveClass(/\boff\b/);
	});

	test('the number while reading is off until you ask, and moves no text', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const margin = page.locator('.margin-number');
		const book = page.locator('main.page');
		const before = await book.boundingBox();
		await tapMiddle(page);
		await expect(margin).toHaveCount(0);
		await tapMiddle(page);
		await page.getByRole('button', { name: 'Text settings' }).click();
		await page.getByText('More settings').click();
		await page.getByRole('switch', { name: /^Page or location while reading/ }).click();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(margin).toHaveCount(0);
		const now = (await said(page)).match(/[\d,]+/)![0];
		await tapMiddle(page);
		await expect(margin).toHaveText(now);
		await expect(margin).toHaveAttribute('aria-hidden', 'true');
		expect(await book.boundingBox()).toEqual(before);
		const top = (await margin.boundingBox())!.y;
		expect(top).toBeGreaterThanOrEqual(before!.y + before!.height);
	});

	for (const theme of ['paper', 'dark', 'night'] as const)
		test(`no axe violations with Go to, Contents and the margin number (${theme})`, async ({
			page
		}) => {
			test.slow(); // four scans
			await page.setViewportSize({ width: 360, height: 780 });
			if (theme === 'dark') await page.emulateMedia({ colorScheme: 'dark' });
			await saveSettings(page, {
				theme: theme === 'dark' ? 'system' : theme,
				placeNumber: true
			});
			await openBook(page);
			await line(page).click();
			expect(await axe(page)).toEqual([]);
			await page.keyboard.press('Escape');
			await contentsNumbers(page);
			expect(await axe(page)).toEqual([]);
			await page.keyboard.press('Escape');
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await goTo(page, '300');
			await expect(page.getByRole('button', { name: /^Back to/ })).toBeVisible();
			expect(await axe(page)).toEqual([]);
			await tapMiddle(page);
			await expect(page.locator('.margin-number')).toBeVisible();
			expect(await axe(page)).toEqual([]);
		});
});

test.describe('Reader progress, by print page', () => {
	test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 640 } });

	// A sample book with no saved place, so it opens at the start.
	const BOOK = '/read/robert-w-chambers_the-king-in-yellow';
	const serve = (page: Page, broken = false) =>
		page.route('**/robert-w-chambers_the-king-in-yellow.epub', (route) =>
			route.fulfill({ contentType: 'application/epub+zip', body: printBook({ broken }) })
		);

	test('names every kind of page (US5)', async ({ page }) => {
		await serve(page);
		await openBook(page, BOOK);
		const seen = new Set<string>();
		for (let i = 0; i < 60; i++) {
			seen.add(await said(page));
			if (seen.has('After page 7')) break;
			await page.keyboard.press('ArrowRight');
			await page.waitForTimeout(300);
		}
		expect([...seen]).toEqual([
			'Before page ix',
			'Page ix',
			'Page x',
			'Page 1 of 7',
			'Page 2 of 7',
			'Page 3 of 7',
			'Page 5 of 7',
			'Page 6 of 7',
			'Page 7 of 7',
			'After page 7'
		]);
	});

	test('goes to a page, a roman page, a skipped page and the ends', async ({ page }) => {
		await serve(page);
		await openBook(page, BOOK);
		for (const [typed, want] of [
			['6', 'Page 6'],
			['ix', 'Page ix'],
			['4', 'Page 3'],
			['90', 'Page 7'],
			['0', 'Page 1']
		]) {
			await goTo(page, typed);
			await expect(page.getByRole('dialog', { name: 'Go to page' })).toHaveCount(0);
			await expect.poll(() => said(page)).toMatch(new RegExp(`^${want}( of 7)?$`));
		}
		// Back keeps the first place of the run (spec 014 FR-010).
		await expect(page.getByRole('button', { name: 'Back to before page ix' })).toBeVisible();
	});

	test('Contents shows the print edition’s pages', async ({ page }) => {
		await serve(page);
		await openBook(page, BOOK);
		await page.getByRole('button', { name: 'Contents' }).click();
		const sheet = page.getByRole('dialog', { name: 'Contents' });
		await expect(sheet).toContainText('7 pages');
		await expect(sheet).toContainText('page numbers of the print edition');
		// The note before page ix and the notes after page 7 have none.
		await expect(sheet.locator('.number')).toHaveText(['ix', '1', '5']);
	});

	test('a list that can’t be trusted falls back to locations (FR-021)', async ({ page }) => {
		await serve(page, true);
		await openBook(page, BOOK);
		expect(await said(page)).toMatch(/^Location 1 of \d+$/);
	});
});
