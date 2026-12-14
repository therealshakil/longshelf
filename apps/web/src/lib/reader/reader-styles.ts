import { fontById, fontFaces } from './fonts.ts';
import { LEADING, MEASURE, type ReaderSettings } from './settings.ts';

/** Token values read from the page, passed into the book's own document (an iframe). */
export interface BookColours {
	/** 'dark' for dark and night, so the book's frame matches the page (no white canvas). */
	scheme: 'light' | 'dark';
	bg: string;
	text: string;
	ink: string;
	muted: string;
	accent: string;
}

export function readColours(el: Element = document.documentElement): BookColours {
	const cs = getComputedStyle(el);
	const v = (n: string) => cs.getPropertyValue(`--r-${n}`).trim();
	const theme = document.documentElement.dataset.theme;
	const dark =
		theme === 'night' ||
		theme === 'dark' ||
		(!theme && matchMedia('(prefers-color-scheme: dark)').matches);
	return {
		scheme: dark ? 'dark' : 'light',
		bg: v('bg'),
		text: v('text'),
		ink: v('ink'),
		muted: v('text-muted'),
		accent: v('accent')
	};
}

const WEIGHT: Record<ReaderSettings['weight'], number> = { regular: 400, medium: 500, bold: 650 };
const LETTERS: Record<ReaderSettings['letters'], [string, string]> = {
	normal: ['0', '0'],
	wider: ['0.04em', '0.12em'],
	widest: ['0.08em', '0.24em']
};

/**
 * Every element inside body except code. Many books set font, colour, line height, weight and
 * spacing on a wrapper (Pachinko's div.galley-rw: serif, black, 1.2em, normal, 0), which beats what it would inherit, so ours must reach each element.
 * Zero specificity past `body`, so the heading, quote and link rules after it still win.
 */
export const DESCENDANTS = 'body :where(*:not(pre, code, kbd, samp, pre *, code *, kbd *, samp *))';
/**
 * Text blocks take the line spacing and, at Medium or Bold, the weight. Headings and inline elements
 * keep their own: a raised first capital's line height, and bold set by class, which 87% of the
 * owner's books use, mostly on spans (research R12, council 2026-12-11).
 */
export const BLOCKS =
	'body :where(p, div, section, article, li, blockquote, dd, dt, td, figcaption)';
/** Elements inside the page whose own backgrounds are cleared in dark themes (26% of books set one). */
export const BACKGROUNDS = 'body :where(*)';

/**
 * Book typography, injected into each section (approved reader mock, spec 002 research R8;
 * spec 010 contracts/text-sheet.md). The chosen font, then Literata, then a generic; headings stay
 * in Literata. Ragged right with no hyphens unless Justify is on (spec 010 FR-002). Old-style
 * figures, first-line indents with no gaps between paragraphs, quiet chapter openings. Preformatted
 * text wraps, or its long lines print over the next page (Moby Dick's footnotes). Only the
 * chosen font's files are named, so no other font downloads (FR-020).
 */
export function bookCss(s: ReaderSettings, c: BookColours, origin: string): string {
	// With the book's font chosen, Literata fills in where the book names none (FR-017, amended
	// 2026-12-11), and the last tile's font isn't loaded.
	const font = fontById(s.ownFonts ? 'literata' : s.font);
	const stack = `'${font.family}', 'Literata', ${font.generic}`;
	const faces =
		font.id === 'literata'
			? fontFaces(font, origin)
			: `${fontFaces(fontById('literata'), origin)}\n${fontFaces(font, origin)}`;
	const forced = (decl: string) => (s.ownFonts ? '' : `\n\t${decl}`);
	const [letter, word] = LETTERS[s.letters];
	const align = s.justify
		? 'text-align: justify !important; hyphens: auto !important; -webkit-hyphens: auto !important;'
		: 'text-align: start !important;';
	return `
${faces}
html { color-scheme: ${c.scheme}; font-family: ${stack}; background: transparent !important; color: ${c.text} !important; }
body {${forced(`font-family: ${stack} !important;`)}
	font-size: ${s.size / 16}rem !important;
	font-weight: ${WEIGHT[s.weight]};
	letter-spacing: ${letter};
	word-spacing: ${word};
	line-height: ${LEADING[s.spacing]} !important;
	max-width: ${MEASURE[s.margins]}em !important;
	margin-inline: auto !important;
	color: ${c.text} !important;
	background: transparent !important;
	hyphens: manual !important;
	-webkit-hyphens: manual !important;
	text-align: start !important;
	font-variant-numeric: oldstyle-nums;
	text-wrap: pretty;
}
${DESCENDANTS} {${forced('font-family: inherit !important;')} color: inherit !important; letter-spacing: inherit !important; word-spacing: inherit !important; }
${BLOCKS} { line-height: inherit !important;${s.weight === 'regular' ? '' : ' font-weight: inherit !important;'} }${c.scheme === 'dark' ? `\n${BACKGROUNDS} { background-color: transparent !important; }` : ''}
p { margin: 0 !important; text-indent: 1.4em; ${align} }
h1 + p, h2 + p, h3 + p, h4 + p, blockquote + p, hr + p, p:first-child { text-indent: 0; }
h1, h2, h3, h4 {${forced("font-family: 'Literata', Georgia, serif !important;")} color: ${c.ink} !important; font-weight: 500; line-height: 1.15; text-align: center; margin: 1.5em 0 1em; text-indent: 0; hyphens: manual; }
blockquote { margin: 1em 0 1em 1.5em; text-align: start; }
blockquote.epigraph, blockquote[epub\\:type~="epigraph"], section[epub\\:type~="epigraph"] blockquote { font-size: 0.85em; font-style: italic; color: ${c.muted} !important; margin: 1em auto 2em; width: fit-content; text-align: start; }
p.poem { font-size: 0.85em; font-style: italic; color: ${c.muted} !important; width: fit-content; margin: 1em auto 2em !important; text-indent: 0; text-align: start !important; hyphens: manual !important; -webkit-hyphens: manual !important; }
.poem + p { text-indent: 0; }
pre { white-space: pre-wrap !important; overflow-wrap: anywhere !important; }
a { color: ${c.accent} !important; }
img { max-width: 100%; height: auto; }
::selection { background: ${c.accent}; color: ${c.bg}; }
`;
}
