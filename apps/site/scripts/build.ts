/**
 * Builds `apps/site/dist/` for `https://longshelf.org/` (spec 017).
 * - Generates `dist/tokens.css` directly from `packages/shared/src/tokens` (no Tailwind).
 * - Copies self-hosted fonts and shared favicons from `apps/web/static/`.
 * - Copies the five vetted public-domain Standard Ebooks covers from `design-mocks/promo-covers/`.
 * - Copies all authored static files from `apps/site/src/`.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tokens, tokensToPlainCss } from '@longshelf/shared/tokens';

export const FONTS = [
	'Literata-var.woff2',
	'Literata-Italic-var.woff2',
	'AtkinsonHyperlegibleNext-var.woff2'
] as const;

export const FAVICONS = ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png'] as const;

export const COVERS = [
	'cover-dubois.png',
	'cover-douglass.png',
	'cover-larsen.png',
	'cover-hughes.png',
	'cover-toomer.png'
] as const;

export function buildSite(siteDir = resolve(import.meta.dirname, '..')): string {
	const repoRoot = resolve(siteDir, '../..');
	const srcDir = join(siteDir, 'src');
	const distDir = join(siteDir, 'dist');
	const webStaticDir = join(repoRoot, 'apps/web/static');
	const promoCoversDir = join(repoRoot, 'design-mocks/promo-covers');

	rmSync(distDir, { recursive: true, force: true });
	mkdirSync(join(distDir, 'fonts'), { recursive: true });
	mkdirSync(join(distDir, 'covers'), { recursive: true });

	// 1. Authoring files from apps/site/src/
	if (existsSync(srcDir)) {
		cpSync(srcDir, distDir, { recursive: true });
	}

	// 2. Bedside Page semantic tokens from packages/shared/src/tokens
	writeFileSync(
		join(distDir, 'tokens.css'),
		tokensToPlainCss(tokens, 'apps/site/scripts/build.ts')
	);

	// 3. Self-hosted fonts from apps/web/static/fonts/
	for (const font of FONTS) {
		const from = join(webStaticDir, 'fonts', font);
		if (!existsSync(from)) throw new Error(`Missing font asset: ${from}`);
		cpSync(from, join(distDir, 'fonts', font));
	}

	// 4. Shared Longshelf favicons from apps/web/static/
	for (const icon of FAVICONS) {
		const from = join(webStaticDir, icon);
		if (!existsSync(from)) throw new Error(`Missing favicon asset: ${from}`);
		cpSync(from, join(distDir, icon));
	}

	// 5. Verified public-domain Standard Ebooks covers from design-mocks/promo-covers/
	for (const cover of COVERS) {
		const from = join(promoCoversDir, cover);
		if (!existsSync(from)) throw new Error(`Missing cover asset: ${from}`);
		cpSync(from, join(distDir, 'covers', cover));
	}

	return distDir;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const out = buildSite();
	console.log(`Built longshelf.org static assets in ${out}`);
}
