// Minimal types for the parts of foliate-js (vendor/foliate-js, pinned) that Longshelf uses.
import type { PageItem } from './place-numbers.ts';

export interface TocItem {
	label: string;
	href: string;
	subitems?: TocItem[];
}

export interface FoliateLocation {
	fraction: number;
	section?: { current: number; total: number };
	location?: { current: number; next: number; total: number };
	/** Minutes left: in this section, and in the book. */
	time?: { section: number; total: number };
	tocItem?: { label: string; href: string };
	cfi: string;
	/** What's on screen. */
	range?: Range | null;
}

export interface FoliateRenderer extends HTMLElement {
	setStyles(css: string): void;
	next(): Promise<void>;
	prev(): Promise<void>;
	readonly start: number;
	readonly viewSize: number;
	/** Screens in this section, and the one showing (from 0); absent for fixed-layout books. */
	readonly pages?: number;
	readonly page?: number;
	readonly atEnd?: boolean;
	goTo(target: {
		index: number;
		anchor?: (doc: Document) => Range | Element | number;
	}): Promise<void>;
	scrollToAnchor(anchor: number): Promise<void>;
	getContents(): { doc: Document; index?: number }[];
}

export interface FoliateView extends HTMLElement {
	book: {
		toc?: TocItem[];
		metadata?: { title?: string; language?: string | string[] };
		pageList?: PageItem[] | null;
		sections: { linear?: string; size?: number; createDocument(): Promise<Document> }[];
		/** EPUB only. */
		resources?: { ncxPath?: string };
		loadText?(path: string): Promise<string | null>;
		resolveHref?(href: string): { index: number; anchor(doc: Document): Element | number } | null;
	};
	renderer: FoliateRenderer;
	lastLocation?: FoliateLocation;
	open(file: string | Blob | FoliateView['book']): Promise<void>;
	/** Counted from the text, so it's the same at any width or text size. Takes a CFI or a link. */
	getCFIProgress(target: string): Promise<{ fraction: number } | null>;
	getProgressOf(
		index: number,
		range: Range
	): { pageItem?: PageItem | null; tocItem?: { label: string; href: string } | null };
	init(opts: { lastLocation?: string; showTextStart?: boolean }): Promise<void>;
	goTo(target: string): Promise<void>;
	goToFraction(fraction: number): Promise<void>;
	goLeft(): Promise<void>;
	goRight(): Promise<void>;
	close(): void;
}

/** What the reader route can do with an open book. */
export interface ReaderApi {
	toc: TocItem[];
	goTo(href: string): Promise<void>;
	goToFraction(fraction: number): Promise<void>;
}
