import { describe, expect, it } from 'vitest';
import { BACKGROUNDS, BLOCKS, bookCss, DESCENDANTS, type BookColours } from './reader-styles.ts';
import { DEFAULTS, type ReaderSettings } from './settings.ts';

const colours: BookColours = {
	scheme: 'light',
	bg: '#f4f1ea',
	text: '#2b2a28',
	ink: '#1a1917',
	muted: '#6b6760',
	accent: '#7a2e2e'
};
const css = (s: Partial<ReaderSettings> = {}) =>
	bookCss({ ...DEFAULTS, ...s }, colours, 'https://example.org');
/** The declarations of the first rule whose selector is exactly `sel`. */
const rule = (text: string, sel: string) => {
	const m = text.match(
		new RegExp(`(^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`)
	);
	return m ? m[2] : '';
};

describe('bookCss (contracts/text-sheet.md)', () => {
	it('sets the size in rem', () => {
		expect(rule(css({ size: 20 }), 'body')).toContain('font-size: 1.25rem');
		expect(rule(css({ size: 14 }), 'body')).toContain('font-size: 0.875rem');
		expect(rule(css({ size: 32 }), 'body')).toContain('font-size: 2rem');
	});

	it('puts the chosen family on html, then Literata, then a generic', () => {
		expect(rule(css({ font: 'garamond' }), 'html')).toContain(
			"font-family: 'EB Garamond', 'Literata', serif"
		);
		expect(rule(css({ font: 'dyslexic' }), 'html')).toContain(
			"font-family: 'OpenDyslexic', 'Literata', sans-serif"
		);
	});

	it('forces the chosen font on body unless the book’s own fonts are on', () => {
		expect(rule(css({ font: 'gentium' }), 'body')).toContain(
			"font-family: 'Gentium Book Plus', 'Literata', serif !important"
		);
		expect(rule(css({ font: 'gentium', ownFonts: true }), 'body')).not.toContain('font-family');
	});

	it('reaches past book wrappers that set their own font and colour', () => {
		const all = rule(css(), DESCENDANTS);
		expect(all).toContain('font-family: inherit !important');
		expect(all).toContain('color: inherit !important');
		const own = rule(css({ ownFonts: true }), DESCENDANTS);
		expect(own).not.toContain('font-family');
		expect(own).toContain('color: inherit !important');
		const out = css();
		expect(out.indexOf(DESCENDANTS)).toBeLessThan(out.indexOf('h1, h2, h3, h4 {'));
		expect(out.indexOf(DESCENDANTS)).toBeLessThan(out.indexOf('a {'));
	});

	it('with the book’s font chosen, Literata fills in and the last tile’s font isn’t loaded', () => {
		const out = css({ font: 'garamond', ownFonts: true });
		expect(rule(out, 'html')).toContain("font-family: 'Literata', 'Literata', serif");
		expect(out).not.toContain('EBGaramond');
	});

	it('passes spacing down to every element and line height to text blocks, not headings or spans', () => {
		const all = rule(css(), DESCENDANTS);
		expect(all).toContain('letter-spacing: inherit !important');
		expect(all).toContain('word-spacing: inherit !important');
		expect(rule(css(), BLOCKS)).toContain('line-height: inherit !important');
		expect(BLOCKS).not.toMatch(/\bh1\b|\bspan\b/);
	});

	it('passes Medium and Bold to text blocks only, so bold set by class on inline text stays', () => {
		expect(rule(css(), BLOCKS)).not.toContain('font-weight');
		expect(rule(css({ weight: 'bold' }), BLOCKS)).toContain('font-weight: inherit !important');
		expect(rule(css({ weight: 'medium' }), BLOCKS)).toContain('font-weight: inherit !important');
		expect(css({ weight: 'bold' })).not.toMatch(/body :where\(\*[^{]*\{[^}]*font-weight/);
	});

	it('clears the book’s own backgrounds in dark themes only', () => {
		const dark = bookCss(DEFAULTS, { ...colours, scheme: 'dark' }, 'https://example.org');
		expect(rule(dark, BACKGROUNDS)).toContain('background-color: transparent !important');
		expect(rule(dark, BACKGROUNDS)).not.toContain('border');
		expect(css()).not.toContain(`${BACKGROUNDS} {`);
	});

	it('keeps headings in Literata, unless the book’s own fonts are on', () => {
		expect(rule(css({ font: 'garamond' }), 'h1, h2, h3, h4')).toContain(
			"font-family: 'Literata', Georgia, serif !important"
		);
		expect(rule(css({ ownFonts: true }), 'h1, h2, h3, h4')).not.toContain('font-family');
	});

	it('writes @font-face rules only for the chosen font and Literata', () => {
		const out = css({ font: 'garamond' });
		expect(out).toContain('/reading-fonts/EBGaramond-var.woff2');
		expect(out).toContain('/fonts/Literata-var.woff2');
		for (const other of ['SourceSerif4', 'GentiumBookPlus', 'OpenDyslexic', 'AtkinsonHyperlegible'])
			expect(out).not.toContain(other);
		expect(css()).not.toContain('/reading-fonts/');
	});

	it('sets the weight on body text', () => {
		expect(rule(css(), 'body')).toContain('font-weight: 400');
		expect(rule(css({ weight: 'medium' }), 'body')).toContain('font-weight: 500');
		expect(rule(css({ weight: 'bold' }), 'body')).toContain('font-weight: 650');
	});

	it('widens letter and word spacing together', () => {
		expect(rule(css(), 'body')).toContain('letter-spacing: 0');
		expect(rule(css(), 'body')).toContain('word-spacing: 0');
		const wider = rule(css({ letters: 'wider' }), 'body');
		expect(wider).toContain('letter-spacing: 0.04em');
		expect(wider).toContain('word-spacing: 0.12em');
		const widest = rule(css({ letters: 'widest' }), 'body');
		expect(widest).toContain('letter-spacing: 0.08em');
		expect(widest).toContain('word-spacing: 0.24em');
	});

	it('is ragged right with no hyphens unless Justify is on', () => {
		const off = css();
		expect(rule(off, 'body')).toContain('text-align: start !important');
		expect(rule(off, 'body')).toContain('hyphens: manual !important');
		expect(rule(off, 'p')).toContain('text-align: start !important');
		expect(off).not.toContain('justify');
		expect(off).not.toContain('hyphens: auto');
	});

	it('justifies and hyphenates paragraphs when Justify is on, but not headings or poems', () => {
		const on = css({ justify: true });
		expect(rule(on, 'p')).toContain('text-align: justify !important');
		expect(rule(on, 'p')).toContain('hyphens: auto !important');
		expect(rule(on, 'h1, h2, h3, h4')).toContain('text-align: center');
		expect(rule(on, 'p.poem')).toContain('text-align: start !important');
		expect(rule(on, 'p.poem')).toContain('hyphens: manual !important');
		expect(rule(on, 'blockquote')).toContain('text-align: start');
	});

	it('wraps preformatted text, so long lines stay on their own page', () => {
		expect(rule(css(), 'pre')).toContain('white-space: pre-wrap !important');
	});

	it('keeps ordinary blockquotes at readable body size and scopes italic muted style to epigraphs', () => {
		const out = css();
		expect(rule(out, 'blockquote')).not.toContain('0.85em');
		expect(rule(out, 'blockquote')).not.toContain('italic');
		expect(out).toContain('blockquote.epigraph');
	});

	it('leaves spacing, margins, colours and chapter openings as they were', () => {
		const out = css({ spacing: 'loose', margins: 'wide' });
		expect(rule(out, 'body')).toContain('line-height: 1.9 !important');
		expect(rule(out, 'body')).toContain('max-width: 24.5em !important');
		expect(rule(out, 'html')).toContain('color: #2b2a28 !important');
		expect(out).toContain(
			'h1 + p, h2 + p, h3 + p, h4 + p, blockquote + p, hr + p, p:first-child { text-indent: 0; }'
		);
	});
});
