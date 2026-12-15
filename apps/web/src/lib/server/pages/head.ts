/**
 * A page's title, summary, one address and link preview (spec 016 R7, contracts/pages.md). Each
 * carries `data-page`, so the app can take them away once the reader has moved to another page.
 * `data-page` comes last: WhatsApp's preview reader skipped tags that opened with it (T026).
 */
import type { LibraryInfo } from '#lib/library/info.ts';
import { esc, type Page } from './text.ts';

/**
 * With scripts running, the page's text stays hidden and the app takes over, so nothing flashes
 * (FR-010). Without them it's the page. The styles only space it out.
 */
const FRAME =
	`<script>document.documentElement.classList.add('js')</script>` +
	`<style>.js #page-text{display:none}html:not(.js){color-scheme:light dark}` +
	`#page-text{max-width:42rem;margin:0 auto;padding:1.5rem 1rem 4rem;` +
	`font:1.0625rem/1.65 'Atkinson Hyperlegible Next',system-ui,sans-serif;overflow-wrap:anywhere}` +
	`#page-text h1{font-size:2rem;line-height:1.15;margin:.75em 0 .4em}` +
	`#page-text h2{font-size:1.3rem;line-height:1.25;margin:2em 0 .6em}` +
	`#page-text p{margin:0 0 .8em}#page-text li{margin:.35em 0}#page-text blockquote{margin:0 0 .8em}` +
	`#page-text button{display:none}</style>`;

export function headTags(page: Page, info: LibraryInfo, origin: string): string {
	const url = origin + page.path;
	const title = page.title ? `${page.title} · ${info.name}` : info.name;
	const meta = (key: 'name' | 'property', name: string, content: string) =>
		`<meta ${key}="${name}" content="${esc(content)}" data-page />`;
	return [
		`<title>${esc(title)}</title>`,
		meta('name', 'description', page.summary),
		`<link rel="canonical" href="${esc(url)}" data-page />`,
		meta('property', 'og:title', page.title || info.name),
		meta('property', 'og:description', page.summary),
		meta('property', 'og:url', url),
		meta('property', 'og:type', page.type ?? 'website'),
		meta('property', 'og:site_name', info.name),
		meta('name', 'twitter:card', 'summary'),
		...(page.image
			? [
					meta('property', 'og:image', origin + page.image.path),
					meta('property', 'og:image:alt', page.image.alt)
				]
			: []),
		FRAME
	].join('\n\t\t');
}

export const textBlock = (page: Page): string =>
	`<div id="page-text">${page.body.includes('<main') ? page.body : `<main>${page.body}</main>`}</div>`;
