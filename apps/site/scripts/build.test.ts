import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { tokens, tokensToPlainCss } from '@longshelf/shared/tokens';
import { buildSite, COVERS, FAVICONS, FONTS } from './build.ts';

const siteDir = resolve(import.meta.dirname, '..');
let distDir: string;

beforeAll(() => {
	distDir = buildSite(siteDir);
});

const readDist = (rel: string) => readFileSync(join(distDir, rel), 'utf8');

describe('apps/site build inventory', () => {
	it('emits every required static asset from contracts/pages.md', () => {
		const expected = [
			'index.html',
			'404.html',
			'tokens.css',
			'styles.css',
			'robots.txt',
			'sitemap.xml',
			'_headers',
			'og-image.png',
			...FAVICONS,
			...FONTS.map((f) => `fonts/${f}`),
			...COVERS.map((c) => `covers/${c}`)
		];
		for (const file of expected) {
			expect(existsSync(join(distDir, file)), `missing dist/${file}`).toBe(true);
		}
	});

	it('generates tokens.css directly from packages/shared/src/tokens without Tailwind', () => {
		const built = readDist('tokens.css');
		expect(built).toBe(tokensToPlainCss(tokens, 'apps/site/scripts/build.ts'));
		expect(built).not.toContain('@theme inline');
	});

	it('ships a 1200x630 PNG og-image.png well below Meta 600 KB cap', () => {
		const bytes = readFileSync(join(distDir, 'og-image.png'));
		const size = statSync(join(distDir, 'og-image.png')).size;
		expect(size).toBeLessThan(600 * 1024);
		expect(bytes[0]).toBe(0x89);
		expect(bytes[1]).toBe(0x50);
		const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		expect(view.getUint32(16)).toBe(1200);
		expect(view.getUint32(20)).toBe(630);
	});
});

describe('index.html metadata, favicons, and content rules', () => {
	it('includes required favicons, theme-color, text-scale, canonical, and Open Graph tags within 300 KB', () => {
		const html = readDist('index.html');
		const headEnd = html.indexOf('</head>');
		expect(headEnd).toBeGreaterThan(0);
		expect(Buffer.byteLength(html.slice(0, headEnd), 'utf8')).toBeLessThan(300 * 1024);

		const head = html.slice(0, headEnd);
		expect(head).toContain('<meta name="text-scale" content="scale"');
		expect(head).toContain(
			'<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f7f7f5"'
		);
		expect(head).toContain(
			'<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1d1c1a"'
		);
		expect(head).toContain('<link rel="canonical" href="https://longshelf.org/"');
		expect(head).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48"');
		expect(head).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml"');
		expect(head).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png"');

		// Every Open Graph / Twitter tag opens with property= or name= on a single line (test-previews.ts rule)
		const meta = new Map<string, string>();
		for (const m of head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)) {
			meta.set(m[1], m[2].trim());
		}
		expect(meta.get('description')).toBeTruthy();
		expect(meta.get('og:type')).toBe('website');
		expect(meta.get('og:site_name')).toBe('Longshelf');
		expect(meta.get('og:url')).toBe('https://longshelf.org/');
		expect(meta.get('og:title')).toBe(
			'Longshelf · A private cloud mirror and offline web reader for Calibre'
		);
		expect(meta.get('og:description')).toBeTruthy();
		expect(meta.get('og:image')).toBe('https://longshelf.org/og-image.png');
		expect(meta.get('og:image:width')).toBe('1200');
		expect(meta.get('og:image:height')).toBe('630');
		expect(meta.get('og:image:alt')).toBeTruthy();
		expect(meta.get('twitter:card')).toBe('summary_large_image');
	});

	it('links to Shakil, Longshelf source, calm, Diaspora, and architecture docs without placeholders or frozen counts', () => {
		const html = readDist('index.html');
		const requiredUrls = [
			'https://github.com/therealshakil',
			'https://github.com/therealshakil/longshelf',
			'https://github.com/therealshakil/calm',
			'https://diaspora.longshelf.org/',
			'https://diaspora.longshelf.org/about',
			'https://github.com/therealshakil/longshelf/blob/main/docs/DESIGN.md',
			'https://github.com/therealshakil/longshelf/blob/main/docs/PLAN.md',
			'https://github.com/therealshakil/longshelf/tree/main/docs/decisions',
			'https://github.com/therealshakil/longshelf/blob/main/docs/DEPLOY.md'
		];
		for (const url of requiredUrls) {
			expect(html, `missing ${url}`).toContain(`href="${url}"`);
		}

		// No placeholder words, availability note, or frozen Diaspora catalogue totals
		expect(html).not.toMatch(/\b(TBD|TODO|placeholder|coming soon)\b/i);
		expect(html).not.toMatch(/open to roles/i);
		expect(html).not.toMatch(/\b(441|451|122|123)\b/);
		expect(html).not.toMatch(/nine languages/i);

		// Attribution for public-domain editions
		expect(html).toContain('Standard Ebooks');
		expect(html).toContain('Project Gutenberg');
		expect(html).toContain('Documenting the American South');
	});
});

describe('404.html, robots.txt, sitemap.xml, and _headers', () => {
	it('ships a calm Bedside Page 404.html with shared favicons, noindex, and link back to /', () => {
		const html = readDist('404.html');
		expect(html).toContain('<meta name="robots" content="noindex"');
		expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48"');
		expect(html).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml"');
		expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png"');
		expect(html).toContain('Page not found');
		expect(html).toContain('href="/"');
	});

	it('ships Spec 016 compliant robots.txt and single-entry sitemap.xml', () => {
		const robots = readDist('robots.txt');
		expect(robots).toContain('User-agent: *');
		expect(robots).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=no');
		expect(robots).toContain('Allow: /');
		expect(robots).toContain('User-agent: GPTBot');
		expect(robots).toContain('Sitemap: https://longshelf.org/sitemap.xml');

		const sitemap = readDist('sitemap.xml');
		const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
		expect(locs).toEqual(['https://longshelf.org/']);
	});

	it('ships Cloudflare static asset _headers matching contracts/pages.md', () => {
		const headers = readDist('_headers');
		expect(headers).toContain('Cache-Control: public, max-age=0, must-revalidate');
		expect(headers).toContain('X-Content-Type-Options: nosniff');
		expect(headers).toContain('Referrer-Policy: strict-origin-when-cross-origin');
		expect(headers).toContain('X-Frame-Options: DENY');
		expect(headers).toContain('/og-image.png');
	});
});
