import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
	{ name: 'desktop', width: 1440, height: 900 },
	{ name: 'phone', width: 390, height: 844 }
] as const;

const THEMES = ['light', 'dark'] as const;

test.describe('longshelf.org accessibility and layout', () => {
	for (const viewport of VIEWPORTS) {
		for (const colorScheme of THEMES) {
			test(`passes WCAG 2.2 AA axe checks with zero overflow (${viewport.name}, ${colorScheme})`, async ({
				browser
			}) => {
				const context = await browser.newContext({ viewport, colorScheme });
				const page = await context.newPage();
				try {
					const response = await page.goto('/', { waitUntil: 'networkidle' });
					expect(response?.status()).toBe(200);

					const results = await new AxeBuilder({ page })
						.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
						.analyze();
					expect(results.violations).toEqual([]);

					const overflow = await page.evaluate(
						() => document.documentElement.scrollWidth - document.documentElement.clientWidth
					);
					expect(overflow).toBeLessThanOrEqual(0);
				} finally {
					await context.close();
				}
			});
		}
	}

	test('remains readable with zero horizontal overflow at 200% text zoom', async ({ browser }) => {
		const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
		const page = await context.newPage();
		try {
			await page.goto('/', { waitUntil: 'networkidle' });
			await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			);
			expect(overflow).toBeLessThanOrEqual(0);
		} finally {
			await context.close();
		}
	});
});

test.describe('progressive enhancement, covers, assets, and 404', () => {
	test('renders all content without scripts and hides the JS-only theme button', async ({
		browser
	}) => {
		const context = await browser.newContext({
			viewport: { width: 1440, height: 900 },
			javaScriptEnabled: false
		});
		const page = await context.newPage();
		try {
			const response = await page.goto('/', { waitUntil: 'load' });
			expect(response?.status()).toBe(200);
			await expect(
				page.getByRole('heading', {
					level: 1,
					name: /private cloud mirror and offline web reader for Calibre/i
				})
			).toBeVisible();
			await expect(
				page.getByRole('heading', { name: 'Live case study: Longshelf Diaspora' })
			).toBeVisible();
			await expect(page.getByRole('heading', { name: "How it's built" })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Built on calm' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Built by Shakil' })).toBeVisible();
			await expect(page.locator('#theme-toggle')).toBeHidden();
		} finally {
			await context.close();
		}
	});

	test('switches theme via the footer button when scripts are enabled', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' });
		await page.goto('/', { waitUntil: 'networkidle' });

		const toggle = page.locator('#theme-toggle');
		await expect(toggle).toBeVisible();
		await expect(toggle).toHaveText('Dark theme');

		await toggle.click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
		await expect(toggle).toHaveText('Light theme');

		await toggle.click();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
		await expect(toggle).toHaveText('Dark theme');
	});

	test('loads all five Diaspora covers unclipped at 2:3 ratio and contains phone scrolling', async ({
		browser
	}) => {
		const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
		const page = await context.newPage();
		try {
			await page.goto('/', { waitUntil: 'networkidle' });
			const imgs = page.locator('.cover-row img');
			await expect(imgs).toHaveCount(5);

			const metrics = await imgs.evaluateAll((nodes) =>
				nodes.map((node) => {
					const img = node as HTMLImageElement;
					const rect = img.getBoundingClientRect();
					return {
						src: img.getAttribute('src'),
						complete: img.complete,
						naturalWidth: img.naturalWidth,
						naturalHeight: img.naturalHeight,
						renderedRatio: rect.width / rect.height
					};
				})
			);

			for (const m of metrics) {
				expect(m.complete, m.src ?? '').toBe(true);
				expect(m.naturalWidth, m.src ?? '').toBeGreaterThan(0);
				expect(m.naturalHeight, m.src ?? '').toBeGreaterThan(0);
				expect(Math.abs(m.renderedRatio - 2 / 3), m.src ?? '').toBeLessThan(0.05);
			}

			const pageOverflow = await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			);
			expect(pageOverflow).toBeLessThanOrEqual(0);
		} finally {
			await context.close();
		}
	});

	test('serves shared favicons, og-image.png, robots.txt, and sitemap.xml with 200', async ({
		request
	}) => {
		for (const path of [
			'/favicon.ico',
			'/favicon.svg',
			'/apple-touch-icon.png',
			'/og-image.png',
			'/robots.txt',
			'/sitemap.xml',
			'/tokens.css',
			'/styles.css'
		]) {
			const res = await request.get(path);
			expect(res.status(), path).toBe(200);
		}
	});

	test('meets WhatsApp/Meta link preview rules and edge response headers', async ({ request }) => {
		const res = await request.get('/', {
			headers: { 'user-agent': 'WhatsApp/2.2236.3 N', 'accept-language': 'en' }
		});
		expect(res.status()).toBe(200);
		expect(res.headers()['x-content-type-options']).toBe('nosniff');
		expect(res.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');
		expect(res.headers()['x-frame-options']).toBe('DENY');
		expect(res.headers()['cache-control']).toBe('public, max-age=0, must-revalidate');

		const html = await res.text();
		const headEnd = html.indexOf('</head>');
		expect(headEnd).toBeGreaterThan(0);
		expect(Buffer.byteLength(html.slice(0, headEnd), 'utf8')).toBeLessThan(300 * 1024);
		const head = html.slice(0, headEnd);
		expect(head).not.toMatch(/<(meta|link) data-page/);

		const og = new Map<string, string>();
		for (const m of head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)) {
			og.set(m[1], m[2].trim());
		}
		expect(og.get('og:title')).toBeTruthy();
		expect(og.get('og:description')).toBeTruthy();
		expect(og.get('og:url')).toBe('https://longshelf.org/');
		expect(og.get('og:image')).toBe('https://longshelf.org/og-image.png');

		const imgRes = await request.get('/og-image.png', {
			headers: { 'user-agent': 'WhatsApp/2.2236.3 N' }
		});
		expect(imgRes.status()).toBe(200);
		expect(imgRes.headers()['content-type']).toMatch(/^image\/png/);
		expect(imgRes.headers()['cache-control']).toBe(
			'public, max-age=604800, stale-while-revalidate=86400'
		);
		const body = await imgRes.body();
		expect(body.length).toBeLessThan(600 * 1024);
		const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
		const width = view.getUint32(16);
		const height = view.getUint32(20);
		expect(width).toBeGreaterThanOrEqual(300);
		expect(width / height).toBeLessThanOrEqual(4);
	});

	test('returns HTTP 404 with a calm Bedside Page linking back to / on unknown paths', async ({
		page
	}) => {
		const res = await page.goto('/nonexistent', { waitUntil: 'networkidle' });
		expect(res?.status()).toBe(404);
		await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
		const back = page.getByRole('link', { name: 'Back to longshelf.org' });
		await expect(back).toHaveAttribute('href', '/');

		const results = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(results.violations).toEqual([]);
	});
});
