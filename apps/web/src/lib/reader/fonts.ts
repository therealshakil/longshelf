import type { Font } from './settings.ts';

/**
 * The reading fonts (spec 010 FR-009, data-model.md). Literata and Atkinson are the interface's own
 * fonts, precached under /fonts/. The other four live under /reading-fonts/, outside the precache,
 * and download only when chosen (FR-020, research R1). All are SIL OFL 1.1 (FR-019).
 */
export interface FontFile {
	path: string;
	/** A single weight, or a variable range like '200 900'. */
	weight: string;
	style: 'normal' | 'italic';
}

export interface ReadingFont {
	id: Font;
	/** Tile label and the name in the offline line. */
	name: string;
	family: string;
	/** Generic fallback after Literata. */
	generic: 'serif' | 'sans-serif';
	files: FontFile[];
	/** The two-glyph "Aa" for the tile (research R3). */
	preview: string;
	licence: string;
}

const statics = (dir: string, stem: string): FontFile[] => [
	{ path: `${dir}/${stem}-Regular.woff2`, weight: '400', style: 'normal' },
	{ path: `${dir}/${stem}-Italic.woff2`, weight: '400', style: 'italic' },
	{ path: `${dir}/${stem}-Bold.woff2`, weight: '700', style: 'normal' },
	{ path: `${dir}/${stem}-BoldItalic.woff2`, weight: '700', style: 'italic' }
];

export const READING_FONTS: readonly ReadingFont[] = [
	{
		id: 'literata',
		name: 'Literata',
		family: 'Literata',
		generic: 'serif',
		files: [
			{ path: '/fonts/Literata-var.woff2', weight: '200 900', style: 'normal' },
			{ path: '/fonts/Literata-Italic-var.woff2', weight: '200 900', style: 'italic' }
		],
		preview: '/fonts/preview/literata.woff2',
		licence: '/fonts/OFL-Literata.txt'
	},
	{
		id: 'source',
		name: 'Source Serif',
		family: 'Source Serif 4',
		generic: 'serif',
		files: [
			{ path: '/reading-fonts/SourceSerif4-var.woff2', weight: '200 900', style: 'normal' },
			{ path: '/reading-fonts/SourceSerif4-Italic-var.woff2', weight: '200 900', style: 'italic' }
		],
		preview: '/fonts/preview/source.woff2',
		licence: '/reading-fonts/OFL-SourceSerif4.txt'
	},
	{
		id: 'garamond',
		name: 'Garamond',
		family: 'EB Garamond',
		generic: 'serif',
		files: [
			{ path: '/reading-fonts/EBGaramond-var.woff2', weight: '400 800', style: 'normal' },
			{ path: '/reading-fonts/EBGaramond-Italic-var.woff2', weight: '400 800', style: 'italic' }
		],
		preview: '/fonts/preview/garamond.woff2',
		licence: '/reading-fonts/OFL-EBGaramond.txt'
	},
	{
		id: 'gentium',
		name: 'Gentium',
		family: 'Gentium Book Plus',
		generic: 'serif',
		files: statics('/reading-fonts', 'GentiumBookPlus'),
		preview: '/fonts/preview/gentium.woff2',
		licence: '/reading-fonts/OFL-GentiumBookPlus.txt'
	},
	{
		id: 'atkinson',
		name: 'Atkinson',
		family: 'Atkinson Hyperlegible Next',
		generic: 'sans-serif',
		files: [
			{ path: '/fonts/AtkinsonHyperlegibleNext-var.woff2', weight: '200 800', style: 'normal' },
			{
				path: '/fonts/AtkinsonHyperlegibleNext-Italic-var.woff2',
				weight: '200 800',
				style: 'italic'
			}
		],
		preview: '/fonts/preview/atkinson.woff2',
		licence: '/fonts/OFL-AtkinsonHyperlegibleNext.txt'
	},
	{
		id: 'dyslexic',
		name: 'OpenDyslexic',
		family: 'OpenDyslexic',
		generic: 'sans-serif',
		files: statics('/reading-fonts', 'OpenDyslexic'),
		preview: '/fonts/preview/dyslexic.woff2',
		licence: '/reading-fonts/OFL-OpenDyslexic.txt'
	}
];

/** Filled by the service worker the first time a reading font is fetched; must match its FONTS. */
export const FONTS_CACHE = 'fonts-v1';

/**
 * Whether a font can draw offline: Literata and Atkinson are in the precached shell; the others
 * only once fetched into FONTS_CACHE (research R11). Never throws.
 */
export async function fontKept(f: ReadingFont): Promise<boolean> {
	if (!f.files[0].path.startsWith('/reading-fonts/')) return true;
	try {
		const cache = await caches.open(FONTS_CACHE);
		return Boolean(await cache.match(f.files[0].path));
	} catch {
		return false;
	}
}

export const fontById = (id: Font): ReadingFont =>
	READING_FONTS.find((f) => f.id === id) ?? READING_FONTS[0];

/** @font-face rules for one font, with absolute URLs for the book's frame. */
export const fontFaces = (f: ReadingFont, origin: string): string =>
	f.files
		.map(
			(file) =>
				`@font-face { font-family: '${f.family}'; src: url('${origin}${file.path}') format('woff2'); font-weight: ${file.weight}; font-style: ${file.style}; font-display: swap; }`
		)
		.join('\n');
