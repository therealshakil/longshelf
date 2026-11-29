/**
 * DocSouth books for a public library (spec 008 FR-021): TEI/XML from the DocSouth Data ZIPs, made
 * into one XHTML page, then an EPUB 3 by Calibre's `ebook-convert`. Ported from the spike
 * (docs/PLAN.md, "Spike log: spec 008, DocSouth to EPUB").
 *
 * - The printer's errors marked `<sic corr="…">` show the correction (a reading edition).
 * - Poems keep stanzas and lines; tables stay tables; headings follow the div depth.
 * - Figures become images when fetched, and are dropped when not; the original cover (`id="cover"`)
 *   becomes the ebook's cover rather than a page.
 * - The UNC credit (CC BY 4.0) goes at the back, as a colophon.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DOMParser, type Element, type Node } from '@xmldom/xmldom';
import type { FillItem } from './list.ts';
import { FetchError, type Fetched, type Http } from './sources.ts';

/** Where the DocSouth Data ZIPs were saved (docs/showcase, research data README). */
export const DOCSOUTH_ZIPS = join(homedir(), '.local/share/longshelf/showcase-research/docsouth');

/** Figures and covers, from the Wayback Machine's copy of docsouth.unc.edu (archived 2026-03). */
export const figureUrl = (ref: string, entity: string) =>
	`https://web.archive.org/web/2026id_/https://docsouth.unc.edu/${ref}/${entity}.jpg`;

const ELEMENT = 1;
const TEXT = 3;

export interface TeiBook {
	/** One XHTML document, ready for `ebook-convert`. */
	xhtml: string;
	title: string;
	/** The printed book's year, from the TEI source header. */
	year?: string;
	/** Figure entity names in reading order (fetch `<entity>.jpg`). */
	figures: string[];
	/** The entity of the photographed original cover, if the TEI has one. */
	cover?: string;
}

export const DOCSOUTH_CREDIT =
	'Electronic edition from Documenting the American South, the University Library at the ' +
	'University of North Carolina at Chapel Hill. Made available under CC BY 4.0 ' +
	'(https://creativecommons.org/licenses/by/4.0/). Credit: the University Library at the ' +
	'University of North Carolina at Chapel Hill.';

const CSS = `
body { font-family: serif; line-height: 1.5; }
h2, h3, h4 { text-align: center; }
.titlepage, .doctitle, .titlepart, .docimprint, .docedition, .byline { text-align: center; }
.titlepage { page-break-inside: avoid; }
.lg { margin: 1em 0 1em 2em; }
.l { margin: 0; text-indent: 0; }
.salute, .dateline { font-style: italic; }
.signed, .dateline { text-align: right; }
.figure { text-align: center; }
.figure img { max-width: 100%; }
.sc { font-variant: small-caps; }
.note { font-size: 0.9em; }
table { border-collapse: collapse; margin: 1em 0; width: 100%; font-size: 0.85em; }
td { border: 1px solid #999; padding: 0.2em 0.3em; vertical-align: top; }
.colophon { margin-top: 3em; font-size: 0.85em; }
`;

const esc = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

const ROMAN: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };

/** A year printed in digits or Roman numerals ("1851", "MDCCCXCIX"), when it's plausible. */
export function yearFrom(date: string): string | undefined {
	const digits = /(?<!\d)(1[5-9]\d\d)(?!\d)/.exec(date)?.[1];
	if (digits) return digits;
	const roman = /\b(M{1,2}[MDCLXVI]*)\b/.exec(date.toUpperCase())?.[1];
	if (!roman) return undefined;
	let total = 0;
	for (let i = 0; i < roman.length; i++) {
		const v = ROMAN[roman[i]];
		const next = ROMAN[roman[i + 1]] ?? 0;
		total += v < next ? -v : v;
	}
	return total >= 1500 && total <= 1999 ? String(total) : undefined;
}

function children(el: Node): Node[] {
	const out: Node[] = [];
	for (let c = el.firstChild; c; c = c.nextSibling) out.push(c);
	return out;
}

function textOf(el: Node | null | undefined): string {
	return el ? tidy(el.textContent ?? '') : '';
}

function first(el: Element, path: string[]): Element | null {
	let cur: Element | null = el;
	for (const name of path) {
		if (!cur) return null;
		cur = (children(cur).find(
			(c) => c.nodeType === ELEMENT && (c as Element).tagName === name
		) as Element) ?? null;
	}
	return cur;
}

function descendant(el: Element, name: string): Element | null {
	const found = el.getElementsByTagName(name);
	return found.length ? (found[0] as Element) : null;
}

interface Context {
	figures: string[];
	cover?: string;
	/** Figures the caller managed to fetch; others are dropped from the page. */
	have: Set<string> | null;
}

function convert(node: Node, ctx: Context, depth: number): string {
	if (node.nodeType === TEXT) return esc(node.nodeValue ?? '');
	if (node.nodeType !== ELEMENT) return '';
	const el = node as Element;
	const t = el.tagName;
	const rend = (el.getAttribute('rend') ?? '').toLowerCase();
	const inner = (d = depth) => children(el).map((c) => convert(c, ctx, d)).join('');

	switch (t) {
		case 'pb':
		case 'gap':
		case 'teiHeader':
			return '';
		case 'lb':
			return '<br/>';
		case 'figure': {
			const entity = el.getAttribute('entity') ?? '';
			const id = el.getAttribute('id') ?? '';
			if (!entity) return '';
			if (id === 'cover') {
				ctx.cover ??= entity;
				ctx.figures.push(entity);
				return '';
			}
			if (id === 'spine' || id === 'back' || id === 'verso') return '';
			ctx.figures.push(entity);
			if (ctx.have && !ctx.have.has(entity)) return '';
			const caption = textOf(descendant(el, 'head'));
			return `<div class="figure"><img src="images/${esc(entity)}.jpg" alt="${esc(caption)}"/>${
				caption ? `<p>${esc(caption)}</p>` : ''
			}</div>`;
		}
		case 'div1':
		case 'div2':
		case 'div3':
		case 'div4':
		case 'div':
			return `<div class="${t}">${inner(depth + 1)}</div>`;
		case 'text':
		case 'front':
		case 'body':
		case 'back':
		case 'group':
		case 'titlePage':
		case 'opener':
		case 'closer':
		case 'epigraph':
		case 'docImprint':
		case 'address':
		case 'docTitle':
			return `<div class="${t.toLowerCase()}">${inner()}</div>`;
		case 'head': {
			const level = Math.min(Math.max(depth, 1) + 1, 4);
			return `<h${level}>${inner()}</h${level}>`;
		}
		case 'p':
		case 'salute':
		case 'dateline':
		case 'signed':
		case 'trailer':
		case 'byline':
		case 'docEdition':
		case 'docDate':
		case 'addrLine':
		case 'docAuthor':
		case 'titlePart':
			return `<p class="${t.toLowerCase()}">${inner()}</p>`;
		case 'lg':
			return `<div class="lg">${inner()}</div>`;
		case 'l':
			return `<p class="l">${inner()}</p>`;
		case 'hi':
		case 'emph':
		case 'title':
		case 'foreign':
			if (rend.includes('bold')) return `<b>${inner()}</b>`;
			if (rend.includes('small') || rend.includes('caps')) return `<span class="sc">${inner()}</span>`;
			if (rend.includes('sup')) return `<sup>${inner()}</sup>`;
			if (rend.includes('under')) return `<u>${inner()}</u>`;
			return `<i>${inner()}</i>`;
		case 'sic': {
			const corr = el.getAttribute('corr');
			return corr !== null && corr !== '' ? esc(corr) : inner();
		}
		case 'list':
			return `<ul>${inner()}</ul>`;
		case 'item':
			return `<li>${inner()}</li>`;
		case 'table':
			return `<table>${inner()}</table>`;
		case 'row':
			return `<tr>${inner()}</tr>`;
		case 'cell':
			return `<td>${inner()}</td>`;
		case 'note':
			return `<span class="note"> [Note: ${inner()}]</span>`;
		default:
			// q, seg, corr, name, date, ref, bibl and the rest: their text, unwrapped.
			return inner();
	}
}

/**
 * One DocSouth TEI file as an XHTML page. `have` names the figures that were fetched; leave it
 * out on a first pass to learn which figures exist.
 */
export function teiToXhtml(xml: string, have: Set<string> | null = null): TeiBook {
	const source = xml.replace(/<!DOCTYPE[\s\S]*?\]>/, '').replace(/<!DOCTYPE[^>]*>/, '');
	const doc = new DOMParser().parseFromString(source, 'text/xml');
	const root = doc.documentElement;
	if (!root) throw new Error('Not a TEI document.');
	const bibl = descendant(root, 'sourceDesc');
	const title = textOf(bibl ? descendant(bibl, 'title') : null).replace(/[.:]$/, '') || 'Untitled';
	const year = yearFrom(textOf(bibl ? descendant(bibl, 'date') : null));
	const text = first(root, ['text']) ?? descendant(root, 'text');
	if (!text) throw new Error('The TEI has no text.');
	const ctx: Context = { figures: [], have };
	const body = convert(text, ctx, 0);
	const xhtml =
		'<?xml version="1.0" encoding="utf-8"?>\n' +
		'<html xmlns="http://www.w3.org/1999/xhtml"><head>' +
		`<title>${esc(title)}</title><style>${CSS}</style></head><body>` +
		body +
		`<div class="colophon"><p>${esc(DOCSOUTH_CREDIT)}</p></div>` +
		'</body></html>';
	return { xhtml, title, year, figures: ctx.figures, cover: ctx.cover };
}

/** Every TEI file in the DocSouth ZIPs, by file name (`neh-brownbox-brownbox.xml`). */
export function docsouthIndex(zipDir = DOCSOUTH_ZIPS): Map<string, { zip: string; member: string }> {
	if (!existsSync(zipDir))
		throw new FetchError(`the DocSouth ZIPs aren't in ${zipDir} (see docs/showcase/first-release.md)`);
	const index = new Map<string, { zip: string; member: string }>();
	for (const z of readdirSync(zipDir).filter((f) => f.endsWith('.zip'))) {
		const zip = join(zipDir, z);
		const listing = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8', maxBuffer: 64e6 });
		for (const member of listing.split('\n'))
			if (member.includes('/xml/') && member.endsWith('.xml'))
				index.set(member.split('/').pop()!, { zip, member });
	}
	return index;
}

/**
 * One DocSouth book as an EPUB in `dir`: its TEI from the ZIPs, its figures and original cover from
 * the Wayback Machine (any that are missing are left out), then `ebook-convert`.
 */
export async function fetchDocSouth(
	item: FillItem,
	dir: string,
	http: Http,
	index: Map<string, { zip: string; member: string }>
): Promise<Fetched> {
	const prefix = `${item.ref.replace('/', '-')}-`;
	const name = [...index.keys()].find((k) => k.startsWith(prefix));
	if (!name) throw new FetchError(`no DocSouth text for ${item.ref} in the ZIPs`);
	const { zip, member } = index.get(name)!;
	const xml = execFileSync('unzip', ['-p', zip, member], { encoding: 'utf8', maxBuffer: 64e6 });

	const plan = teiToXhtml(xml);
	const images = join(dir, 'images');
	mkdirSync(images, { recursive: true });
	const have = new Set<string>();
	for (const entity of plan.figures) {
		const body = await http.get(figureUrl(item.ref, entity));
		if (!body) continue;
		writeFileSync(join(images, `${entity}.jpg`), Buffer.from(body));
		have.add(entity);
	}
	const book = teiToXhtml(xml, have);
	const html = join(dir, 'book.html');
	writeFileSync(html, book.xhtml);
	const cover = book.cover && have.has(book.cover) ? join(images, `${book.cover}.jpg`) : undefined;

	const epub = join(dir, 'book.epub');
	const args = [
		html,
		epub,
		'--title',
		item.title,
		'--authors',
		item.author,
		'--language',
		item.lang,
		'--publisher',
		'Documenting the American South, UNC Chapel Hill (CC BY 4.0)',
		'--level1-toc',
		'//h:h2',
		'--level2-toc',
		'//h:h3',
		'--epub-version',
		'3',
		...(book.year ? ['--pubdate', book.year] : []),
		...(cover ? ['--cover', cover] : ['--no-default-epub-cover'])
	];
	const r = spawnSync('ebook-convert', args, { encoding: 'utf8', maxBuffer: 64e6 });
	if (r.error || r.status !== 0 || !existsSync(epub))
		throw new FetchError(
			`ebook-convert couldn't make the EPUB (${r.error?.message ?? (r.stderr || r.stdout).trim().split('\n').slice(-1)[0]})`
		);
	return { id: item.ref, year: book.year, cover, files: [{ format: 'EPUB', path: epub }] };
}
