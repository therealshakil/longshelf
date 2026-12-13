import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Spec 002 US2: read comfortably.
const MIDDLEMARCH = '/read/george-eliot_middlemarch';

async function openBook(page: Page, path = MIDDLEMARCH) {
	await page.goto(path);
	// The book renders inside foliate's frame; wait until some text has loaded.
	await expect
		.poll(
			async () => {
				for (const f of page.frames())
					if (
						f !== page.mainFrame() &&
						(await f.evaluate(() => document.body?.innerText.length ?? 0).catch(() => 0)) > 200
					)
						return true;
				return false;
			},
			{ timeout: 15_000 }
		)
		.toBe(true);
}

/** The book's section frame with the most text. */
async function bookFrame(page: Page) {
	let best = page.mainFrame();
	let most = 0;
	for (const f of page.frames()) {
		if (f === page.mainFrame()) continue;
		const n = await f.evaluate(() => document.body?.innerText.length ?? 0).catch(() => 0);
		if (n > most) [best, most] = [f, n];
	}
	return best;
}

/** A computed style of the book's body. */
const bodyStyle = async (page: Page, prop: string) =>
	(await bookFrame(page)).evaluate(
		(p) => getComputedStyle(document.body).getPropertyValue(p),
		prop
	);

async function openText(page: Page) {
	await page.getByRole('button', { name: 'Text settings' }).click();
	const sheet = page.getByRole('dialog', { name: 'Text' });
	await expect(sheet).toBeVisible();
	return sheet;
}

async function tapMiddle(page: Page) {
	const vp = page.viewportSize()!;
	await page.mouse.click(vp.width / 2, vp.height / 2);
}

test.describe('Reader', () => {
	test('arrow keys turn the page', async ({ page }) => {
		await openBook(page);
		// The saved place (a CFI) moves with every page turn.
		const place = () =>
			page.evaluate(() =>
				Object.entries(localStorage)
					.filter(([k]) => k.includes('place'))
					.map(([, v]) => v)
					.join()
			);
		await expect.poll(place).not.toBe('');
		const before = await place();
		for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
		await expect.poll(place).not.toBe(before);
	});

	test('a tap in the middle hides the bars and a second tap shows them', async ({ page }) => {
		await openBook(page);
		const top = page.locator('header.top');
		await expect(top).not.toHaveClass(/\boff\b/);
		await tapMiddle(page);
		await expect(top).toHaveClass(/\boff\b/);
		await tapMiddle(page);
		await expect(top).not.toHaveClass(/\boff\b/);
	});

	test('text settings apply at once and persist for every book', async ({ page }) => {
		await openBook(page);
		await page.getByRole('button', { name: 'Text settings' }).click();
		await page.getByText('More settings').click();
		await page.getByText('Loose', { exact: true }).click();
		await page.getByText('Night', { exact: true }).click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
		await page.keyboard.press('Escape');
		await openBook(page, '/read/herman-melville_moby-dick');
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
		const saved = await page.evaluate(() =>
			JSON.parse(localStorage.getItem('longshelf.reader.v1')!)
		);
		expect(saved).toMatchObject({ spacing: 'loose', theme: 'night' });
	});

	test('the Kobo notice sits in the top bar and Go there dismisses it', async ({ page }) => {
		await openBook(page);
		const notice = page.locator('header.top').getByRole('status');
		await expect(notice).toContainText('Kobo is further on');
		await notice.getByRole('button', { name: 'Go there' }).click();
		await expect(notice).toHaveCount(0);
	});

	test('a saved mid-chapter place resumes with its first line whole', async ({ page }) => {
		await page.addInitScript(() =>
			localStorage.setItem('longshelf.reader.v1', JSON.stringify({ page: 'scroll' }))
		);
		await openBook(page);
		await page.mouse.move(720, 450);
		await page.mouse.wheel(0, 523);
		await page.waitForTimeout(1000); // the place saves shortly after scrolling stops
		await page.reload();
		await page.waitForFunction(() => {
			const view = document.querySelector('foliate-view') as
				(Element & { lastLocation?: object }) | null;
			return !!view?.lastLocation;
		});
		await expect
			.poll(() =>
				page.evaluate(() => {
					const r = (
						document.querySelector('foliate-view') as unknown as {
							renderer: HTMLElement & { getContents(): { doc: Document }[] };
						}
					).renderer;
					const top = r.getBoundingClientRect().top;
					for (const { doc } of r.getContents()) {
						const frameTop = doc.defaultView!.frameElement!.getBoundingClientRect().top;
						const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
						const range = doc.createRange();
						while (walker.nextNode()) {
							if (!walker.currentNode.textContent?.trim()) continue;
							range.selectNodeContents(walker.currentNode);
							for (const line of range.getClientRects())
								if (line.bottom + frameTop > top + 0.5) return top - (line.top + frameTop);
						}
					}
					return Number.POSITIVE_INFINITY;
				})
			)
			.toBeLessThanOrEqual(1);
	});

	test('Contents lists chapters and marks where you are', async ({ page }) => {
		await openBook(page);
		await page.getByRole('button', { name: 'Contents' }).click();
		const nav = page.getByRole('navigation', { name: 'Chapters' });
		await expect(nav.getByRole('button').first()).toBeVisible();
		await expect(nav.locator('[aria-current="location"]')).toHaveCount(1);
	});

	test('a book without a file says so plainly', async ({ page }) => {
		await page.goto('/read/leo-tolstoy_anna-karenina_constance-garnett');
		await expect(page.getByText('This book isn’t on this device yet.')).toBeVisible();
	});

	for (const [scheme, theme] of [
		['light', null],
		['dark', null],
		['dark', 'night']
	] as const)
		for (const width of [390, 1440])
			test(`no axe violations in the reader chrome (${theme ?? scheme}, ${width}px)`, async ({
				page
			}) => {
				await page.setViewportSize({ width, height: 900 });
				await page.emulateMedia({ colorScheme: scheme });
				if (theme)
					await page.addInitScript(() =>
						localStorage.setItem('longshelf.reader.v1', JSON.stringify({ theme: 'night' }))
					);
				await openBook(page);
				// The book's own markup (Project Gutenberg) is out of scope; Longshelf's chrome is in.
				const results = await new AxeBuilder({ page })
					.exclude('foliate-view')
					.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
					.analyze();
				expect(results.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
			});
});

// Spec 010 US1: change text on a phone while seeing the page.
test.describe('Text sheet', () => {
	test('on a phone it rises from the bottom and leaves the page in view, undimmed', async ({
		page
	}) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const sheet = await openText(page);
		const box = (await sheet.boundingBox())!;
		expect(box.y + box.height).toBeCloseTo(780, 0);
		expect(box.x).toBe(0);
		expect(box.width).toBe(360);
		expect(box.y).toBeGreaterThanOrEqual(780 / 3); // SC-002
		const overlay = page.locator('[data-slot="sheet-overlay"]');
		if (await overlay.count())
			expect(await overlay.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
				'rgba(0, 0, 0, 0)'
			);
	});

	test('on a wide screen it opens from the right', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await openBook(page);
		const box = (await (await openText(page)).boundingBox())!;
		expect(box.x + box.width).toBeCloseTo(1280, 0);
		expect(box.y).toBe(0);
		expect(box.height).toBeCloseTo(800, 0);
	});

	test('the first view holds size, font, theme and page in order', async ({ page }) => {
		await openBook(page);
		const sheet = await openText(page);
		await expect(sheet.getByRole('button', { name: 'Smaller text' })).toBeVisible();
		await expect(sheet.getByRole('status')).toHaveText('20 px');
		await expect(sheet.getByRole('button', { name: 'Larger text' })).toBeVisible();
		const fonts = sheet.getByRole('radiogroup', { name: 'Font' }).getByRole('radio');
		const names = [
			'Literata',
			'Source Serif',
			'Garamond',
			'Gentium',
			'Atkinson',
			'OpenDyslexic',
			/^Book's font/
		];
		await expect(fonts).toHaveCount(names.length);
		for (const [i, name] of names.entries()) await expect(fonts.nth(i)).toHaveAccessibleName(name);
		const theme = sheet.getByRole('radiogroup', { name: 'Theme' });
		for (const name of ['Match system', 'Paper', 'Night'])
			await expect(theme.getByRole('radio', { name })).toBeVisible();
		const pageMode = sheet.getByRole('radiogroup', { name: 'Page' }).getByRole('radio');
		await expect(pageMode).toHaveCount(2);
		await expect(pageMode.first()).toHaveAccessibleName('Turn pages');
		await expect(pageMode.first()).toBeChecked();
	});

	for (const width of [320, 360, 640])
		test(`every option row stays on one line at ${width} px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await openBook(page);
			const sheet = await openText(page);
			const problems = await sheet.evaluate((root) => {
				const out: string[] = [];
				const panel = root.getBoundingClientRect();
				for (const g of root.querySelectorAll('[role="radiogroup"]')) {
					const r = g.getBoundingClientRect();
					if (r.right > panel.right + 0.5 || r.left < panel.left - 0.5)
						out.push(`${g.getAttribute('aria-label') ?? g.id} overflows`);
					const tops = new Set(
						[...g.querySelectorAll('label')].map((l) => Math.round(l.getBoundingClientRect().top))
					);
					if (g.classList.contains('seg') && tops.size > 1) out.push(`${g.id} wraps`);
					for (const l of g.querySelectorAll('label span'))
						if (l.scrollWidth > l.clientWidth + 1) out.push(`"${l.textContent}" is cut off`);
				}
				return out;
			});
			expect(problems).toEqual([]);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
				width
			);
		});

	test('size steps change the page at once and stop at the ends', async ({ page }) => {
		await openBook(page);
		const sheet = await openText(page);
		await sheet.getByRole('button', { name: 'Larger text' }).click();
		await expect(sheet.getByRole('status')).toHaveText('22 px');
		await expect.poll(() => bodyStyle(page, 'font-size')).toBe('22px');
		await expect(sheet).toBeVisible(); // FR-006: it stays open
		await page.evaluate(() =>
			localStorage.setItem('longshelf.reader.v1', JSON.stringify({ size: 32 }))
		);
		await page.reload();
		await openBook(page);
		const top = await openText(page);
		await expect(top.getByRole('button', { name: 'Larger text' })).toBeDisabled();
		await page.evaluate(() =>
			localStorage.setItem('longshelf.reader.v1', JSON.stringify({ size: 14 }))
		);
		await page.reload();
		await openBook(page);
		const bottom = await openText(page);
		await expect(bottom.getByRole('button', { name: 'Smaller text' })).toBeDisabled();
	});

	test('font, theme and page apply while the sheet stays open', async ({ page }) => {
		await openBook(page);
		const sheet = await openText(page);
		await sheet.getByText('Garamond', { exact: true }).click();
		await expect(sheet.getByRole('radio', { name: 'Garamond' })).toBeChecked();
		await expect.poll(() => bodyStyle(page, 'font-family')).toMatch(/^"EB Garamond"/);
		await sheet.getByText('Night', { exact: true }).click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
		await sheet.getByText('Scroll', { exact: true }).click();
		await expect(sheet.getByRole('radio', { name: 'Scroll' })).toBeChecked();
		await expect(sheet).toBeVisible();
		const saved = await page.evaluate(() =>
			JSON.parse(localStorage.getItem('longshelf.reader.v1')!)
		);
		expect(saved).toMatchObject({ font: 'garamond', theme: 'night', page: 'scroll' });
	});

	test('it closes by Escape, the close button and a tap on the page, and focus returns to Aa', async ({
		page
	}) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const aa = page.getByRole('button', { name: 'Text settings' });
		let sheet = await openText(page);
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await expect(aa).toBeFocused();
		sheet = await openText(page);
		await sheet.getByRole('button', { name: 'Close' }).click();
		await expect(sheet).toBeHidden();
		await expect(aa).toBeFocused();
		sheet = await openText(page);
		await page.mouse.click(180, 150);
		await expect(sheet).toBeHidden();
	});

	test('it stays open when the window crosses the phone width', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await openBook(page);
		const sheet = await openText(page);
		await page.setViewportSize({ width: 360, height: 780 });
		await expect(sheet).toBeVisible();
		const box = (await sheet.boundingBox())!;
		expect(box.y + box.height).toBeCloseTo(780, 0);
		expect(box.width).toBe(360);
	});
});

// Spec 010 US2: choose a font that suits the reader.
test.describe('Reading fonts', () => {
	test('none downloads until chosen, and a chosen one loads only its own files', async ({
		page
	}) => {
		const fonts: string[] = [];
		page.on('request', (r) => {
			const path = new URL(r.url()).pathname;
			if (path.startsWith('/reading-fonts/') || path.startsWith('/fonts/preview/'))
				fonts.push(path);
		});
		await openBook(page);
		expect(fonts.filter((f) => f.startsWith('/reading-fonts/'))).toEqual([]); // SC-004
		const sheet = await openText(page);
		await expect.poll(() => fonts.length).toBeGreaterThan(0);
		expect(fonts.every((f) => f.startsWith('/fonts/preview/'))).toBe(true); // FR-021
		fonts.length = 0;
		await sheet.getByText('Garamond', { exact: true }).click();
		await expect.poll(() => bodyStyle(page, 'font-family')).toMatch(/^"EB Garamond"/);
		await expect.poll(() => fonts.length).toBeGreaterThan(0);
		expect(fonts.every((f) => f.startsWith('/reading-fonts/EBGaramond'))).toBe(true);
	});

	test('every font reaches the page', async ({ page }) => {
		await openBook(page);
		const sheet = await openText(page);
		const families: [string, RegExp][] = [
			['Source Serif', /^"Source Serif 4"/],
			['Gentium', /^"Gentium Book Plus"/],
			['Atkinson', /^"Atkinson Hyperlegible Next"/],
			['OpenDyslexic', /^OpenDyslexic/],
			['Literata', /^Literata/]
		];
		for (const [name, family] of families) {
			await sheet.getByText(name, { exact: true }).click();
			await expect.poll(() => bodyStyle(page, 'font-family')).toMatch(family);
		}
	});

	test('font and theme reach past a wrapper that sets its own (Pachinko’s galley div)', async ({
		page
	}) => {
		await openBook(page);
		const sheet = await openText(page);
		await sheet.getByText('OpenDyslexic', { exact: true }).click();
		await sheet.getByText('Night', { exact: true }).click();
		const wrapped = () =>
			bookFrame(page).then((f) =>
				f.evaluate(() => {
					let p = document.getElementById('wrapped');
					if (!p) {
						const div = document.createElement('div');
						div.style.cssText =
							'font-family: serif; color: rgb(0, 0, 0); background-color: rgb(220, 220, 220)';
						p = div.appendChild(document.createElement('p'));
						p.id = 'wrapped';
						p.textContent = 'History has failed us, but no matter.';
						document.body.prepend(div);
					}
					const cs = getComputedStyle(p);
					return [
						cs.fontFamily,
						cs.color === getComputedStyle(document.body).color,
						getComputedStyle(p.parentElement!).backgroundColor
					];
				})
			);
		// Night clears the book's own background (Pachinko's grey scene breaks).
		await expect
			.poll(wrapped)
			.toEqual([expect.stringMatching(/^OpenDyslexic/), true, 'rgba(0, 0, 0, 0)']);
	});

	test('a chosen font is kept for offline; one never chosen says it will come back', async ({
		page,
		context
	}) => {
		test.setTimeout(90_000);
		await page.goto(MIDDLEMARCH);
		await page.evaluate(() => navigator.serviceWorker.ready);
		await page.reload();
		await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
		await openBook(page);
		let sheet = await openText(page);
		await sheet.getByText('Garamond', { exact: true }).click();
		const kept = () =>
			page.evaluate(async () =>
				Boolean(await (await caches.open('fonts-v1')).match('/reading-fonts/EBGaramond-var.woff2'))
			);
		await expect.poll(kept).toBe(true); // SC-005
		await context.setOffline(true);
		expect(
			await page.evaluate(async () => (await fetch('/reading-fonts/EBGaramond-var.woff2')).ok)
		).toBe(true);
		await page.keyboard.press('Escape');
		sheet = await openText(page);
		await expect(sheet.getByText(/comes back when you're online/)).toHaveCount(0);
		await sheet.getByText('Gentium', { exact: true }).click();
		await expect(sheet.getByText("Gentium comes back when you're online.")).toBeVisible();
		await expect(sheet.getByRole('radio', { name: 'Gentium' })).toBeChecked();
		await context.setOffline(false);
	});
});

// Spec 010 US3: fine-tune under More.
test.describe('More settings', () => {
	async function openMore(page: Page) {
		const sheet = await openText(page);
		const summary = sheet.getByText('More settings');
		await expect(sheet.locator('details')).not.toHaveAttribute('open'); // FR-012
		await summary.click();
		return sheet;
	}

	test('it holds the fine settings in order and grows the phone sheet', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 780 });
		await openBook(page);
		const sheet = await openText(page);
		const before = (await sheet.boundingBox())!.height;
		await sheet.getByText('More settings').click();
		for (const name of ['Line spacing', 'Margins', 'Weight', 'Letter spacing'])
			await expect(sheet.getByRole('radiogroup', { name })).toBeVisible();
		await expect(sheet.getByRole('switch', { name: /^Justify/ })).toHaveAttribute(
			'aria-checked',
			'false'
		);
		await expect(sheet.getByRole('switch')).toHaveCount(2); // Justify, and the place number (spec 013)
		for (const button of [
			sheet.getByRole('button', { name: 'Back to the defaults' }),
			sheet.getByRole('button', { name: 'Larger text' }),
			sheet.getByRole('switch', { name: /^Justify/ })
		])
			await expect(button).toHaveCSS('cursor', 'pointer');
		await expect.poll(async () => (await sheet.boundingBox())!.height).toBeGreaterThan(before);
	});

	test('weight and letter spacing reach the page', async ({ page }) => {
		await openBook(page);
		const sheet = await openMore(page);
		await sheet.getByText('Bold', { exact: true }).click();
		await expect.poll(() => bodyStyle(page, 'font-weight')).toBe('650');
		await sheet.getByText('Widest', { exact: true }).click();
		await expect.poll(() => bodyStyle(page, 'letter-spacing')).toBe('1.6px'); // 0.08em at 20px
		await expect.poll(() => bodyStyle(page, 'word-spacing')).toBe('4.8px'); // 0.24em
	});

	test('line spacing, weight and letter spacing reach past a wrapper that sets its own (Pachinko)', async ({
		page
	}) => {
		await openBook(page);
		const wrapped = () =>
			bookFrame(page).then((f) =>
				f.evaluate(() => {
					let p = document.getElementById('wrapped');
					if (!p) {
						const div = document.createElement('div');
						div.style.cssText =
							'line-height: 1.2em; font-weight: normal; letter-spacing: 0; word-spacing: 0';
						p = div.appendChild(document.createElement('p'));
						p.id = 'wrapped';
						p.innerHTML =
							'History has <b>failed</b> us, <span style="font-weight: bold">but</span> no matter.';
						document.body.prepend(div);
					}
					const cs = getComputedStyle(p);
					const b = getComputedStyle(p.querySelector('b')!);
					const span = getComputedStyle(p.querySelector('span')!);
					return [
						cs.lineHeight,
						cs.fontWeight,
						cs.letterSpacing,
						Number(b.fontWeight) > 650,
						span.fontWeight
					];
				})
			);
		const sheet = await openMore(page);
		await sheet.getByText('Loose', { exact: true }).click();
		await sheet.getByText('Bold', { exact: true }).click();
		await sheet.getByText('Widest', { exact: true }).click();
		// 1.9 × 20 px; 650; 0.08em at 20 px; bold text stays bolder than Bold, and so does a span the
		// book makes bold itself (most books do it by class).
		await expect.poll(wrapped).toEqual(['38px', '650', '1.6px', true, '700']);
	});

	test('Justify gives an even edge with hyphens; off, ragged with none', async ({ page }) => {
		await openBook(page);
		const para = async () =>
			(await bookFrame(page)).evaluate(() => {
				const p = [...document.querySelectorAll('p:not(.poem)')].find(
					(x) => x.textContent!.length > 200
				)!;
				const cs = getComputedStyle(p);
				return [cs.textAlign, cs.hyphens, document.documentElement.lang];
			});
		const [align, hyphens, lang] = await para();
		expect(align).toBe('start');
		expect(hyphens).toBe('manual');
		expect(lang).not.toBe(''); // set from the book's language when a section has none
		const sheet = await openMore(page);
		await sheet.getByRole('switch', { name: /^Justify/ }).click();
		await expect.poll(async () => (await para()).slice(0, 2)).toEqual(['justify', 'auto']);
	});

	test('Book’s font is a choice beside the fonts; it lets the edition’s font through, Literata where it has none', async ({
		page
	}) => {
		await openBook(page);
		const sheet = await openText(page);
		await sheet.getByText('Garamond', { exact: true }).click();
		// An edition's own font on body (an inline style stands in for it): forced over until chosen.
		const editionFont = () =>
			bookFrame(page).then((f) =>
				f.evaluate(() => {
					document.body.style.fontFamily = 'serif';
					return getComputedStyle(document.body).fontFamily;
				})
			);
		const noFont = () =>
			bookFrame(page).then((f) =>
				f.evaluate(() => {
					document.body.style.fontFamily = '';
					return getComputedStyle(document.body).fontFamily;
				})
			);
		await expect.poll(editionFont).toMatch(/^"EB Garamond"/);
		const book = sheet.getByRole('radio', { name: /^Book's font/ });
		await sheet.getByText("Book's font", { exact: true }).click();
		await expect(book).toBeChecked();
		await expect(sheet.getByRole('radio', { name: 'Garamond' })).not.toBeChecked();
		await expect.poll(editionFont).toBe('serif');
		await expect.poll(noFont).toMatch(/^Literata/);
		// Choosing a tile again hands the page back to it.
		await sheet.getByText('Garamond', { exact: true }).click();
		await expect(book).not.toBeChecked();
		await expect.poll(editionFont).toMatch(/^"EB Garamond"/);
	});

	test('Back to the defaults puts every setting back at once', async ({ page }) => {
		await openBook(page);
		const sheet = await openMore(page);
		await sheet.getByRole('button', { name: 'Larger text' }).click();
		await sheet.getByText('Gentium', { exact: true }).click();
		await sheet.getByText('Scroll', { exact: true }).click();
		await sheet.getByText('Loose', { exact: true }).click();
		await sheet.getByText('Bold', { exact: true }).click();
		await sheet.getByText('Wider', { exact: true }).click();
		await sheet.getByRole('switch', { name: /^Justify/ }).click();
		await sheet.getByRole('button', { name: 'Back to the defaults' }).click();
		await expect(sheet.getByRole('status')).toHaveText('20 px');
		await expect(sheet.getByRole('radio', { name: 'Literata' })).toBeChecked();
		await expect(sheet.getByRole('radio', { name: 'Turn pages' })).toBeChecked();
		await expect(sheet.getByRole('switch', { name: /^Justify/ })).toHaveAttribute(
			'aria-checked',
			'false'
		);
		await expect
			.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('longshelf.reader.v1')!)))
			.toEqual({
				size: 20,
				font: 'literata',
				spacing: 'normal',
				margins: 'medium',
				page: 'pages',
				theme: 'system',
				weight: 'regular',
				letters: 'normal',
				justify: false,
				ownFonts: false,
				placeNumber: false
			});
	});

	test('the largest size with wide margins fits a 320 px screen', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 700 });
		await page.addInitScript(() =>
			localStorage.setItem('longshelf.reader.v1', JSON.stringify({ size: 32, margins: 'wide' }))
		);
		await openBook(page);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			320
		);
		const sheet = await openMore(page);
		const overflow = await sheet.evaluate((root) => root.scrollWidth > root.clientWidth + 1);
		expect(overflow).toBe(false);
	});
});

// Spec 010 SC-006, FR-023: the sheet passes axe in every theme, at phone and laptop widths.
test.describe('Text sheet accessibility', () => {
	for (const theme of ['paper', 'dark', 'night'] as const)
		for (const width of [360, 1280])
			test(`no violations in ${theme} at ${width} px, first view and More`, async ({ page }) => {
				await page.setViewportSize({ width, height: 800 });
				// Dark is the system theme in a dark-mode browser; Paper and Night are chosen.
				if (theme === 'dark') await page.emulateMedia({ colorScheme: 'dark' });
				else
					await page.addInitScript(
						(t) =>
							localStorage.setItem(
								'longshelf.reader.v1',
								JSON.stringify({ theme: t, weight: 'bold' })
							),
						theme
					);
				await openBook(page);
				const sheet = await openText(page);
				const scan = async () =>
					(
						await new AxeBuilder({ page })
							.include('[data-slot="sheet-content"]')
							.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
							.analyze()
					).violations.map((v) => `${v.id} (${v.nodes.length})`);
				expect(await scan()).toEqual([]);
				await sheet.getByText('More settings').click();
				await sheet.getByRole('switch', { name: /^Justify/ }).click();
				expect(await scan()).toEqual([]);
			});
});
