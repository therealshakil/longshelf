/**
 * Where you are, as a number (spec 013). A book that lists its print edition's pages uses those
 * ("Page 212 of 358"); every other book uses locations, counted from its text ("Location 412 of
 * 1,340"). One book never mixes the two.
 */
import type { FoliateView } from './foliate.d.ts';

type Book = FoliateView['book'];

export type PlaceKind = 'page' | 'location';

/** An entry of a book's print page list, as the engine or the NCX gives it. */
export interface PageItem {
	label?: string | null;
	href?: string | null;
	subitems?: PageItem[] | null;
}

/** A listed print page, with the section (file) it starts in. */
export interface PrintPage {
	label: string;
	href: string;
	index: number;
}

/** What the reader shows for a place: "Page 212 of 358", "Page xii", "After page 358". */
export interface Place {
	kind: PlaceKind;
	before: 'Page' | 'Location' | 'Before page' | 'After page';
	number: string;
	total?: string;
	/** For the bottom margin while reading; empty where no page is listed. */
	margin: string;
}

/** The engine's own size for a location (view.js), kept so the two counts agree (FR-003). */
const LOCATION_BYTES = 1500;

const grouped = (n: number) => n.toLocaleString('en');
const isNumber = (label: string) => /^\d+$/.test(label);

/** "[Pg 250]" and "Page 250" are 250. */
export const cleanLabel = (label: string) =>
	label
		.trim()
		.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
		.replace(/^(?:page|pg|p)(?:[.\s]+|(?=\d))/i, '')
		.trim();

const flatten = (items: PageItem[]): PageItem[] =>
	items.flatMap((i) => [i, ...flatten(i.subitems ?? [])]);

/**
 * The print pages in book order, or null if the list can't be trusted (FR-021, research R8): most
 * links must lead into the book, labels must differ, and the numbers must mostly rise.
 */
export function printPages(
	items: PageItem[] | null | undefined,
	sectionOf: (href: string) => number | undefined
): PrintPage[] | null {
	const all = flatten(items ?? []);
	const pages = all.flatMap((i) => {
		const label = cleanLabel(i.label ?? '');
		const index = i.href ? sectionOf(i.href) : undefined;
		return label && index !== undefined ? [{ label, href: i.href!, index }] : [];
	});
	if (pages.length < 2 || pages.length < all.length / 2) return null;
	const numbers = pages.filter((p) => isNumber(p.label)).map((p) => Number(p.label));
	if (numbers.length === 0) return null;
	const repeats = pages.length - new Set(pages.map((p) => p.label)).size;
	if (repeats > pages.length * 0.1) return null;
	const falls = numbers.filter((n, i) => i > 0 && n < numbers[i - 1]).length;
	if (falls > Math.max(1, numbers.length * 0.1)) return null;
	// Some lists end with the copyright page; the sort keeps each file's own order.
	return pages.sort((a, b) => a.index - b.index);
}

/** Resolve an NCX link the way the engine does, so the engine can look it up. */
const fromNcx = (src: string, ncxPath: string) => {
	const url = new URL(src, `https://book.invalid/${ncxPath}`);
	return decodeURI(url.pathname.slice(1) + url.hash);
};

/**
 * The older NCX print list. The engine reads it only when the EPUB 3 contents is missing, which
 * skips every Project Gutenberg book (research R7).
 */
export async function ncxPageList(
	book: Book,
	parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml')
): Promise<PageItem[]> {
	const path = book.resources?.ncxPath;
	if (!path || !book.loadText) return [];
	try {
		const xml = await book.loadText(path);
		if (!xml) return [];
		return [...parse(xml).getElementsByTagNameNS('*', 'pageTarget')].map((target) => {
			const src = target.getElementsByTagNameNS('*', 'content')[0]?.getAttribute('src');
			return {
				label: target.getElementsByTagNameNS('*', 'text')[0]?.textContent,
				href: src ? fromNcx(src, path) : null
			};
		});
	} catch {
		return []; // An unreadable list counts as none.
	}
}

/** What was typed in the Go to box, worked out (contract, "Go to box"). */
export type Target = { page: PrintPage } | { location: number };

/** Turns places into numbers and back, for one open book. */
export class PlaceNumbers {
	readonly kind: PlaceKind;
	/** The highest print page number, or the number of locations. */
	readonly total: number;
	readonly #pages: PrintPage[];
	readonly #numbered: PrintPage[];
	readonly #sizes: number[];
	readonly #size: number;

	constructor(sections: { linear?: string; size?: number }[], pages: PrintPage[] | null) {
		this.#sizes = sections.map((s) => (s.linear !== 'no' && s.size && s.size > 0 ? s.size : 0));
		this.#size = this.#sizes.reduce((a, b) => a + b, 0);
		this.#pages = pages ?? [];
		this.#numbered = this.#pages
			.filter((p) => isNumber(p.label))
			.sort((a, b) => Number(a.label) - Number(b.label));
		this.kind = pages ? 'page' : 'location';
		this.total = pages
			? Number(this.#numbered.at(-1)!.label)
			: Math.max(1, Math.ceil(this.#size / LOCATION_BYTES));
	}

	get totalText() {
		return grouped(this.total);
	}

	/** The location at a fraction through the whole book, from 1 to the total. */
	locationAt(fraction: number): number {
		const at = Math.floor((fraction * this.#size) / LOCATION_BYTES + 1e-6) + 1;
		return Math.min(this.total, Math.max(1, at));
	}

	/** How far through the whole book a section starts. */
	sectionStart(index: number): number {
		const before = this.#sizes.slice(0, index).reduce((a, b) => a + b, 0);
		return this.#size ? before / this.#size : 0;
	}

	/** The section holding the middle of a location, and how far into it that is. */
	sectionAt(location: number): { index: number; fraction: number } {
		let left = Math.min((location - 0.5) * LOCATION_BYTES, this.#size - 1);
		for (const [index, size] of this.#sizes.entries()) {
			if (size && left < size) return { index, fraction: Math.max(0, left / size) };
			left -= size;
		}
		return { index: 0, fraction: 0 };
	}

	location(n: number): Place {
		const number = grouped(n);
		return { kind: 'location', before: 'Location', number, total: this.totalText, margin: number };
	}

	/** `label` is the last page listed before the place; none means nothing is listed yet. */
	page(label: string | undefined, section: number): Place {
		if (section > this.#pages.at(-1)!.index)
			return { kind: 'page', before: 'After page', number: this.totalText, margin: '' };
		if (!label)
			return { kind: 'page', before: 'Before page', number: this.#pages[0].label, margin: '' };
		if (!isNumber(label)) return { kind: 'page', before: 'Page', number: label, margin: label };
		const number = grouped(Number(label));
		return { kind: 'page', before: 'Page', number, total: this.totalText, margin: number };
	}

	/** Where typed text leads, or null if it's no place in this book. */
	find(typed: string): Target | null {
		const text = typed.trim().replace(/(?<=\d),(?=\d)/g, '');
		const n = isNumber(text) ? Number(text) : null;
		if (this.kind === 'location')
			return n === null ? null : { location: Math.min(this.total, Math.max(1, n)) };
		const exact = this.#pages.find((p) => p.label.toLowerCase() === text.toLowerCase());
		if (exact) return { page: exact };
		if (n === null) return null;
		// A page the list skips, such as a blank one: the nearest before it.
		return { page: this.#numbered.findLast((p) => Number(p.label) <= n) ?? this.#numbered[0] };
	}
}

/** The first text at or after a node (or the start of the document), as a collapsed range. */
export function firstText(doc: Document, from?: Node | null): Range {
	const range = doc.createRange();
	const walker = doc.createTreeWalker(doc.body ?? doc.documentElement, NodeFilter.SHOW_TEXT);
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (!node.nodeValue?.trim()) continue;
		if (from && from !== node && !from.contains(node))
			if (!(from.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
		range.setStart(node, node.nodeValue.search(/\S/));
		range.collapse(true);
		return range;
	}
	range.selectNodeContents(from ?? doc.body ?? doc.documentElement);
	range.collapse(true);
	return range;
}

/** The place a fraction through a document's text, counted as the engine counts it. */
export function textAt(doc: Document, fraction: number): Range {
	const range = doc.createRange();
	const walker = doc.createTreeWalker(doc.body ?? doc.documentElement, NodeFilter.SHOW_TEXT);
	const nodes: Node[] = [];
	for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
	const length = (n: Node) => n.nodeValue?.length ?? 0;
	let left = Math.floor(nodes.reduce((sum, n) => sum + length(n), 0) * fraction);
	for (const node of nodes) {
		if (left < length(node)) {
			range.setStart(node, left);
			range.collapse(true);
			return range;
		}
		left -= length(node);
	}
	return firstText(doc);
}
