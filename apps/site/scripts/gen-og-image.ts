/**
 * Generates `apps/site/src/og-image.png` (1200x630) deterministically with Playwright (spec 017 T015).
 * Uses Longshelf's Bedside Page tokens and self-hosted Literata + Atkinson Hyperlegible Next fonts.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { tokens, tokensToPlainCss } from '@longshelf/shared/tokens';

const siteDir = resolve(import.meta.dirname, '..');
const repoRoot = resolve(siteDir, '../..');
const fontsDir = join(repoRoot, 'apps/web/static/fonts');
const outPath = join(siteDir, 'src/og-image.png');

const fontDataUri = (file: string) =>
	`data:font/woff2;base64,${readFileSync(join(fontsDir, file)).toString('base64')}`;

const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8" />
<style>
${tokensToPlainCss(tokens, 'apps/site/scripts/gen-og-image.ts')}

@font-face {
	font-family: 'Literata';
	src: url('${fontDataUri('Literata-var.woff2')}') format('woff2');
	font-weight: 200 900;
	font-style: normal;
}

@font-face {
	font-family: 'Atkinson Hyperlegible Next';
	src: url('${fontDataUri('AtkinsonHyperlegibleNext-var.woff2')}') format('woff2');
	font-weight: 200 800;
	font-style: normal;
}

* { box-sizing: border-box; }

html, body {
	margin: 0;
	width: 1200px;
	height: 630px;
	overflow: hidden;
	background: var(--r-bg);
	color: var(--r-text);
	font-family: var(--r-font-ui);
	-webkit-font-smoothing: antialiased;
}

.card {
	width: 1200px;
	height: 630px;
	padding: 64px 80px;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	background: var(--r-bg);
}

.top {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding-bottom: 28px;
	border-bottom: 2px solid var(--r-control);
}

.brand {
	display: inline-flex;
	align-items: center;
	gap: 16px;
	font-family: var(--r-font-reading);
	font-weight: 600;
	font-size: 38px;
	line-height: 1;
	letter-spacing: -0.01em;
	color: var(--r-ink);
}

.brand svg {
	width: 44px;
	height: 44px;
}

.domain {
	font-size: 24px;
	color: var(--r-text-muted);
	letter-spacing: 0.01em;
}

.middle {
	padding: 20px 0;
}

h1 {
	margin: 0;
	font-family: var(--r-font-reading);
	font-weight: 600;
	font-size: 62px;
	line-height: 1.08;
	letter-spacing: -0.018em;
	color: var(--r-ink);
	max-width: 19ch;
}

.lead {
	margin: 26px 0 0;
	font-size: 28px;
	line-height: 1.4;
	color: var(--r-text);
	max-width: 44ch;
}

.bottom {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding-top: 24px;
	border-top: 1px solid var(--r-border);
	font-size: 22px;
	color: var(--r-text-muted);
}

.accent-dot {
	color: var(--r-accent);
	font-weight: 650;
}
</style>
</head>
<body>
	<div class="card">
		<div class="top">
			<div class="brand">
				<svg viewBox="0 0 256 256" aria-hidden="true">
					<path fill="var(--r-ink)" d="M16 16H64V192H240V240H16Z" />
					<path fill="var(--r-accent)" d="M117.27 176.00L186.82 157.37L149.55 18.27L80.00 36.91Z" />
				</svg>
				<span>Longshelf</span>
			</div>
			<span class="domain">longshelf.org</span>
		</div>

		<div class="middle">
			<h1>A private cloud mirror and offline web reader for Calibre</h1>
			<p class="lead">One person per deployment, $0 on Cloudflare's free tier, designed for low-sensory reading.</p>
		</div>

		<div class="bottom">
			<span>Open-source Calibre sync, Cloudflare edge mirror, and offline PWA</span>
			<span class="accent-dot">Built by Shakil on calm</span>
		</div>
	</div>
</body>
</html>`;

const browser = await chromium.launch();
try {
	const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
	await page.setContent(html, { waitUntil: 'load' });
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: outPath, type: 'png' });
	console.log(`Generated ${outPath}`);
} finally {
	await browser.close();
}
