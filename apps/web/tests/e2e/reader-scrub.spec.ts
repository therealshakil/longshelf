import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { printBook } from './print-book.ts';

// Spec 014: drag the reader's progress bar; the page waits until you let go.
const MIDDLEMARCH = '/read/george-eliot_middlemarch';
const PRINTED = '/read/robert-w-chambers_the-king-in-yellow';

const line = (page: Page) => page.getByRole('button', { name: /, go to (page|location)$/ });
const said = async (page: Page) =>
	(await line(page).textContent())!
		.replace(/\s+/g, ' ')
		.replace(/(, go to| of) .*/, '')
		.trim();
const track = (page: Page) => page.locator('footer .track');
const label = (page: Page) => page.locator('footer .label');
const slider = (page: Page) => page.getByRole('slider', { name: 'Move through the book' });
const back = (page: Page) => page.getByRole('button', { name: /^Back to (page|location)/ });
const cfi = (page: Page) =>
	page.evaluate(
		() =>
			(document.querySelector('foliate-view') as unknown as { lastLocation: { cfi: string } })
				.lastLocation.cfi
	);
const saved = (page: Page) =>
	page.evaluate(() =>
		JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.includes('reader.v1')))
	);

async function openBook(page: Page, path = MIDDLEMARCH) {
	await page.goto(path);
	await expect(line(page)).toBeVisible({ timeout: 20_000 });
	await expect(slider(page)).toBeEnabled();
	await page.waitForTimeout(800); // fonts settle the page
}
/** Press the bar and drag to a point along it, without letting go. */
async function dragTo(page: Page, at: number, up = 0) {
	const r = (await track(page).boundingBox())!;
	const y = r.y + r.height / 2;
	await page.mouse.move(r.x + r.width * 0.5, y);
	await page.mouse.down();
	await page.mouse.move(r.x + r.width * at, y, { steps: 6 });
	if (up) await page.mouse.move(r.x + r.width * at, y - up, { steps: 4 });
}
const named = async (page: Page) => (await label(page).locator('.number').textContent())!.trim();
/** Drag, let go, and wait until the place line agrees with the label. */
async function goBy(page: Page, at: number) {
	await dragTo(page, at);
	const want = await named(page);
	await page.mouse.up();
	await expect(label(page)).toHaveCount(0);
	await expect.poll(() => said(page)).toBe(want);
	return want;
}
const servePrinted = (page: Page) =>
	page.route('**/robert-w-chambers_the-king-in-yellow.epub', (route) =>
		route.fulfill({ contentType: 'application/epub+zip', body: printBook() })
	);
/** The words on the screen, run together. */
const onScreen = (page: Page) =>
	page.evaluate(() => {
		const view = document.querySelector('foliate-view') as unknown as {
			lastLocation: { range: Range };
		};
		return view.lastLocation.range.toString().replace(/\s+/g, '');
	});

test.describe('Dragging the progress bar', () => {
	for (const width of [320, 360, 1280])
		test(`opens the place the label names, and not before, at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 780 });
			await openBook(page);
			const start = { cfi: await cfi(page), saved: await saved(page), said: await said(page) };
			await dragTo(page, 0.8);
			await expect(label(page)).toBeVisible();
			await expect(label(page).locator('.chapter')).toHaveText(/^Book \w+ · Chapter/);
			const size = await label(page).boundingBox();
			await expect(label(page).locator('.words')).not.toBeEmpty();
			expect(await label(page).boundingBox()).toEqual(size);
			await expect(page.locator('footer .left')).toHaveText('Drag up to cancel');
			expect(await cfi(page)).toBe(start.cfi);
			expect(await saved(page)).toBe(start.saved);
			expect(await said(page)).toBe(start.said);
			const want = await named(page);
			const chapter = await label(page).locator('.chapter').textContent();
			await page.mouse.up();
			await expect.poll(() => said(page)).toBe(want);
			await page.waitForTimeout(800);
			expect(await said(page)).toBe(want);
			expect(await cfi(page)).not.toBe(start.cfi);
			const head = (await page.locator('header .where').textContent())!.replace(/\s+/g, ' ');
			expect(head.trim()).toBe(chapter!.trim());
		});

	test('the bar has its own room, and covers no text (FR-003, FR-004)', async ({ page }) => {
		for (const width of [320, 360, 1280]) {
			await page.setViewportSize({ width, height: 780 });
			await openBook(page);
			const bar = (await track(page).boundingBox())!;
			const text = (await page.locator('main.page').boundingBox())!;
			const foot = (await page.locator('footer.bottom').boundingBox())!;
			expect(bar.height).toBeGreaterThanOrEqual(24);
			expect(bar.y + bar.height).toBeLessThanOrEqual((await line(page).boundingBox())!.y + 0.5);
			expect(text.y + text.height).toBeLessThanOrEqual(foot.y + 0.5);
		}
	});

	test('a tap moves too, and a drag reaches both ends (FR-013)', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const r = (await track(page).boundingBox())!;
		await page.mouse.click(r.x + r.width * 0.75, r.y + 12);
		await expect.poll(() => said(page)).toMatch(/^Location 9[67]\d$/);
		await page.waitForTimeout(400);
		expect(await goBy(page, 1.04)).toBe('Location 1,303');
		await page.waitForTimeout(400);
		expect(await goBy(page, -0.04)).toBe('Location 1');
	});

	test('dragging up, or Escape, changes nothing (SC-003)', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const start = { cfi: await cfi(page), saved: await saved(page) };
		await dragTo(page, 0.9, 220);
		await expect(label(page)).toContainText('Let go to stay where you are');
		expect(await named(page)).toBe(await said(page));
		await page.mouse.up();
		await expect(label(page)).toHaveCount(0);
		await dragTo(page, 0.9);
		await page.keyboard.press('Escape');
		await expect(label(page)).toHaveCount(0);
		await page.mouse.up();
		await expect(page.locator('footer.bottom')).not.toHaveClass(/\boff\b/);
		await page.waitForTimeout(600);
		expect({ cfi: await cfi(page), saved: await saved(page) }).toEqual(start);
		await expect(back(page)).toHaveCount(0);
	});

	test('a finger drags it, and the system taking over cancels', async ({ browser, baseURL }) => {
		const context = await browser.newContext({
			baseURL,
			hasTouch: true,
			isMobile: true,
			viewport: { width: 360, height: 780 }
		});
		const page = await context.newPage();
		await openBook(page);
		const cdp = await context.newCDPSession(page);
		const r = (await track(page).boundingBox())!;
		const y = r.y + 12;
		const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', x?: number) =>
			cdp.send('Input.dispatchTouchEvent', {
				type,
				touchPoints: x === undefined ? [] : [{ x, y }]
			});
		const start = await said(page);
		await touch('touchStart', r.x + 150);
		await touch('touchMove', r.x + 250);
		await expect(label(page)).toBeVisible();
		await touch('touchCancel');
		await expect(label(page)).toHaveCount(0);
		expect(await said(page)).toBe(start);
		await touch('touchStart', r.x + 150);
		await touch('touchMove', r.x + 200);
		await touch('touchMove', r.x + 250);
		await page.waitForTimeout(200); // until the last movement has arrived
		const want = await named(page);
		await touch('touchEnd');
		await expect.poll(() => said(page)).toBe(want);
		await context.close();
	});

	for (const width of [320, 360, 412])
		test(`for thumbs: tall, apart from the place line, clear of the edges, at ${width}px`, async ({
			browser,
			baseURL
		}) => {
			const size = { baseURL, viewport: { width, height: 740 } };
			const lastLine = (page: Page) =>
				page.evaluate(() => {
					const { lastLocation, renderer } = document.querySelector('foliate-view') as unknown as {
						lastLocation: { range: Range };
						renderer: { getContents(): { doc: Document }[] };
					};
					const frame = renderer.getContents()[0].doc.defaultView!.frameElement!;
					const top = frame.getBoundingClientRect().top;
					return Math.max(...[...lastLocation.range.getClientRects()].map((r) => r.bottom + top));
				});
			const mouse = await browser.newContext(size);
			const before = await mouse.newPage();
			await openBook(before);
			const context = await browser.newContext({ ...size, hasTouch: true, isMobile: true });
			const page = await context.newPage();
			await openBook(page);
			const bar = (await track(page).boundingBox())!;
			const place = (await line(page).boundingBox())!;
			expect(bar.height).toBeGreaterThanOrEqual(44);
			expect(bar.x).toBeGreaterThanOrEqual(44);
			expect(bar.x + bar.width).toBeLessThanOrEqual(width - 44);
			expect(place.y - (bar.y + bar.height)).toBeGreaterThanOrEqual(8);
			// No line of text is lost, or covered by the taller bar.
			expect(Math.abs((await lastLine(page)) - (await lastLine(before)))).toBeLessThanOrEqual(1);
			expect(await lastLine(page)).toBeLessThanOrEqual(
				(await page.locator('footer.bottom').boundingBox())!.y
			);
			// A fingertip on the bar's very edge is the bar's, not the book's or the place line's.
			for (const [across, down] of [
				[0.3, 2],
				[0.2, bar.height - 2],
				[0, 4]
			]) {
				const was = await said(page);
				await page.touchscreen.tap(bar.x + bar.width * across + 0.1, bar.y + down);
				await expect.poll(() => said(page), `${across}, ${down}`).not.toBe(was);
				await expect(page.getByRole('dialog')).toHaveCount(0);
				await page.waitForTimeout(400);
			}
			expect(await said(page)).toMatch(/^Location [12]$/);
			await mouse.close();
			await context.close();
		});

	test('works in Scroll', async ({ page }) => {
		await page.addInitScript(() =>
			localStorage.setItem('longshelf.reader.v1', JSON.stringify({ page: 'scroll' }))
		);
		await openBook(page);
		await goBy(page, 0.7);
		await expect(back(page)).toBeVisible();
	});

	test('Back keeps the place you were reading through a run of moves (FR-010)', async ({
		page
	}) => {
		test.slow();
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const start = { cfi: await cfi(page), said: await said(page) };
		const name = `Back to ${start.said.toLowerCase()}`;
		await goBy(page, 0.6);
		await goBy(page, 0.8);
		await line(page).click();
		await page.getByRole('textbox', { name: 'Go to location' }).fill('200');
		await page.keyboard.press('Enter');
		await expect.poll(() => said(page)).toBe('Location 200');
		await goBy(page, 0.2);
		await goBy(page, 0.95);
		await expect(back(page)).toHaveText(name);
		await back(page).click();
		await expect.poll(() => cfi(page)).toBe(start.cfi);
		await expect(back(page)).toHaveCount(0);
		// A page turn ends the run: Back stays until the next move, which starts from there.
		await goBy(page, 0.6);
		await page.waitForTimeout(400);
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(600);
		await page.keyboard.press('ArrowRight');
		await page.waitForTimeout(800);
		await expect(back(page)).toHaveText(name);
		const turned = { cfi: await cfi(page), said: await said(page) };
		await goBy(page, 0.9);
		await expect(back(page)).toHaveText(`Back to ${turned.said.toLowerCase()}`);
		await back(page).click();
		await expect.poll(() => cfi(page)).toBe(turned.cfi);
	});

	test('the words are on the screen that opens, ten times of ten (SC-005)', async ({ page }) => {
		test.slow();
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		for (const at of [0.03, 0.12, 0.21, 0.33, 0.42, 0.55, 0.64, 0.73, 0.82, 0.94]) {
			await dragTo(page, at);
			const words = label(page).locator('.words');
			await expect(words).not.toBeEmpty();
			// A sentence can start on the last line, so look for its opening words.
			const first = (await words.textContent())!.replace(/\s+/g, '').slice(0, 10);
			const want = await named(page);
			await page.mouse.up();
			await expect.poll(() => said(page)).toBe(want);
			await page.waitForTimeout(500);
			expect(await onScreen(page), `${at}`).toContain(first);
		}
	});

	test('the keyboard steps, opens and cancels (US4)', async ({ page }) => {
		await openBook(page);
		const start = { cfi: await cfi(page), said: await said(page) };
		const n = Number(start.said.replace(/\D/g, ''));
		await slider(page).focus();
		await page.keyboard.press('ArrowRight');
		await expect(label(page).locator('.number')).toHaveText(`Location ${n + 1}`);
		await expect(slider(page)).toHaveAttribute(
			'aria-valuetext',
			/^Location \d+ of 1,303, Book IV · Chapter 40$/
		);
		await page.keyboard.press('PageDown');
		await expect(label(page).locator('.chapter')).toHaveText(/Chapter 41$/);
		await page.keyboard.press('PageUp');
		await expect(label(page).locator('.chapter')).toHaveText(/Chapter 40$/);
		await page.keyboard.press('Escape');
		await expect(label(page)).toHaveCount(0);
		await expect(page.locator('footer.bottom')).not.toHaveClass(/\boff\b/);
		expect(await cfi(page)).toBe(start.cfi);
		// Leaving the bar cancels as well.
		await page.keyboard.press('PageDown');
		await page.keyboard.press('Shift+Tab');
		await expect(label(page)).toHaveCount(0);
		await slider(page).focus();
		await page.keyboard.press('PageDown');
		const want = await named(page);
		await page.keyboard.press('Enter');
		await expect.poll(() => said(page)).toBe(want);
		await expect(slider(page)).toBeFocused();
		// The button does what Enter does.
		await page.keyboard.press('End');
		await page.getByRole('button', { name: 'Open location 1,303' }).click();
		await expect.poll(() => said(page)).toBe('Location 1,303');
		await expect(slider(page)).toBeFocused();
		await expect(back(page)).toHaveText(`Back to ${start.said.toLowerCase()}`);
	});

	test('after a drag, the arrow keys still turn pages', async ({ page }) => {
		await openBook(page);
		await goBy(page, 0.6);
		await page.waitForTimeout(400);
		const landed = await cfi(page);
		await page.keyboard.press('ArrowRight');
		await expect.poll(() => cfi(page)).not.toBe(landed);
		await expect(label(page)).toHaveCount(0);
	});

	for (const theme of ['paper', 'dark', 'night'] as const)
		test(`no axe violations at rest or mid-drag (${theme})`, async ({ page }) => {
			test.slow();
			if (theme === 'dark') await page.emulateMedia({ colorScheme: 'dark' });
			await page.addInitScript(
				(t) => localStorage.setItem('longshelf.reader.v1', JSON.stringify({ theme: t })),
				theme === 'dark' ? 'system' : theme
			);
			const axe = async () =>
				(
					await new AxeBuilder({ page })
						.exclude('foliate-view')
						.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
						.analyze()
				).violations.map((v) => `${v.id} (${v.nodes.length})`);
			for (const [width, at] of [
				[360, 0.7],
				[1280, 0.5]
			]) {
				await page.setViewportSize({ width, height: 780 });
				await openBook(page);
				expect(await axe()).toEqual([]);
				await dragTo(page, at);
				await expect(label(page).locator('.words')).not.toBeEmpty();
				expect(await axe()).toEqual([]);
				await page.mouse.up();
			}
		});
});

test.describe('Dragging through print pages', () => {
	test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 640 } });

	test('opens the page it names, and the text before and after them', async ({ page }) => {
		await servePrinted(page);
		await openBook(page, PRINTED);
		const seen = new Set<string>();
		for (const at of [0.2, 0.35, 0.5, 0.65, 0.8, 0.99]) {
			seen.add(await goBy(page, at));
			await page.waitForTimeout(400);
			seen.add(await said(page));
		}
		expect(seen).toContain('After page 7');
		expect([...seen].filter((s) => /^Page \d$/.test(s)).length).toBeGreaterThanOrEqual(3);
		await expect(page.getByRole('button', { name: 'Back to before page ix' })).toBeVisible();
		// Full circle: there's nowhere left to go back to.
		expect(await goBy(page, 0)).toBe('Before page ix');
		await expect(page.getByRole('button', { name: /^Back to .*page/ })).toHaveCount(0);
	});
});
