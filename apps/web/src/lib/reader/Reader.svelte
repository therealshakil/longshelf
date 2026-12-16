<!--
	The one wrapper around foliate-js (AGENTS.md stack, research R2). It opens a book, applies the
	text settings, reports where you are, and reports taps by zone: the middle third toggles the
	bars, the edges turn pages in page mode.
-->
<script module lang="ts">
	import type { Spot as Stop } from './place-numbers.ts';

	/** Where a drag along the progress bar would land, and how to go there (spec 014). */
	export interface Scrub {
		spots: Stop[];
		/** A drag has started: count exact chapter starts where several share a file. */
		begin(): void;
		chapterAt(spot: Stop): string;
		/** The first words there, read without moving the page. */
		peek(spot: Stop): Promise<{ words: string; chapter?: string }>;
		/** False if it didn't get there. */
		go(spot: Stop): Promise<boolean>;
	}
</script>

<script lang="ts">
	/* eslint-disable svelte/prefer-svelte-reactivity -- the maps here are lookups, never shown as state */
	import { onMount } from 'svelte';
	import {
		chapterText,
		flattenToc,
		openBook,
		placeLabel,
		type Chapter,
		type FoliateBook
	} from './chapters.ts';
	import type { FoliateLocation, FoliateView, ReaderApi, TocItem } from './foliate.d.ts';
	import {
		firstLetter,
		firstText,
		ncxPageList,
		PlaceNumbers,
		printPages,
		sentenceStart,
		textAt,
		wordsFrom,
		type Place,
		type PlaceKind,
		type Target
	} from './place-numbers.ts';
	import { bookCss, readColours } from './reader-styles.ts';
	import { measurePx } from './settings.ts';
	import type { ReaderSettings } from './settings.ts';

	let {
		src,
		settings,
		themeKey,
		startCfi,
		startHref,
		startFraction,
		onReady,
		onRelocate,
		onPlace,
		onChapterFinished,
		onTap,
		onKey,
		onError
	}: {
		src: string;
		settings: ReaderSettings;
		/** Changes when the theme changes, so colours are re-read. */
		themeKey: string;
		startCfi?: string;
		startHref?: string;
		startFraction?: number;
		onReady?: (api: ReaderApi) => void;
		onRelocate?: (loc: FoliateLocation) => void;
		/**
		 * Where you are as a page or location, where that sits on the progress bar (0 to 1), and the
		 * turns left in the chapter if they can be counted.
		 */
		onPlace?: (place: Place, bar: number, turnsLeft: number | undefined) => void;
		/**
		 * A chapter (contents entry) was left for the next one, so the owner finished it (US4). The
		 * text is handed over once for summarising; Longshelf doesn't keep it.
		 */
		onChapterFinished?: (chapter: {
			href: string;
			ordinal: number;
			label: string;
			text: string;
		}) => void;
		onTap?: (zone: 'left' | 'middle' | 'right') => void;
		/** A key pressed while focus is inside the book (forwarded so page keys work there too). */
		onKey?: (e: KeyboardEvent) => void;
		onError?: (message: string) => void;
	} = $props();

	let hostEl = $state<HTMLDivElement>();
	let view: FoliateView | null = null;
	let flatToc: Chapter[] = [];
	let lastOrdinal = -1;

	let numbers: PlaceNumbers | null = null;
	/** After a jump, the number asked for stands until the next turn: it's on the screen (R10). */
	let asked: { place: Place; bar?: number; at: number } | null = null;
	let jumps = 0;
	const screenAt = () => {
		const { page, start } = view!.renderer;
		return settings.page === 'pages' ? (page ?? start) : start;
	};

	const sectionOf = (book: FoliateBook, href: string) => {
		const index = book.resolveHref?.(href)?.index;
		return index !== undefined && index >= 0 ? index : undefined;
	};

	/** Chapters (entries with none under them) by the file they start in, and every entry's file. */
	let chapterFiles: { leaves: Map<number, string[]>; starts: Set<number> } | null = null;
	function filesOfChapters() {
		if (chapterFiles) return chapterFiles;
		const leaves = new Map<number, string[]>();
		const starts = new Set<number>();
		const add = (items: TocItem[]) => {
			for (const item of items) {
				const index = item.href ? sectionOf(view!.book, item.href) : undefined;
				if (index !== undefined) starts.add(index);
				if (item.subitems?.length) add(item.subitems);
				else if (index !== undefined) leaves.set(index, [...(leaves.get(index) ?? []), item.href]);
			}
		};
		add(view?.book.toc ?? []);
		return (chapterFiles = { leaves, starts });
	}

	/** Turns left, only when this file is exactly one chapter (FR-006). */
	function turnsLeft(index: number): number | undefined {
		const { pages, page } = view!.renderer;
		if (settings.page !== 'pages' || pages === undefined || page === undefined) return undefined;
		const { leaves, starts } = filesOfChapters();
		const here = leaves.get(index);
		if (here?.length !== 1) return undefined;
		const next = view!.book.sections.findIndex((s, i) => i > index && s.linear !== 'no');
		if (next >= 0 && !starts.has(next)) return undefined;
		// The chapter must start the file; anything more than a page number before it is another's end.
		const doc = view!.renderer.getContents().find((c) => c.index === index)?.doc;
		const start = doc && view!.book.resolveHref?.(here[0])?.anchor(doc);
		if (doc && start instanceof doc.defaultView!.Element) {
			const before = doc.createRange();
			before.setStart(doc.body, 0);
			before.setEndBefore(start);
			if (before.toString().trim().length > 40) return undefined;
		}
		return Math.max(0, pages - page - 1);
	}

	async function placeOf(loc: FoliateLocation): Promise<{ place: Place; bar: number }> {
		const n = numbers!;
		const section = loc.section?.current ?? 0;
		const { atEnd } = view!.renderer;
		const through = atEnd ? 1 : (await view!.getCFIProgress(loc.cfi))?.fraction;
		if (n.kind === 'page') {
			const start = loc.range?.cloneRange();
			start?.collapse(true);
			const item = start && view!.getProgressOf(section, start).pageItem;
			return { place: n.page(item?.label ?? undefined, section), bar: through ?? loc.fraction };
		}
		const at = atEnd
			? n.total
			: through !== undefined
				? n.locationAt(through)
				: (loc.location?.current ?? 0) + 1;
		return { place: n.location(at), bar: n.barAt(at) };
	}

	async function reportPlace() {
		const loc = view?.lastLocation;
		if (!loc || !numbers) return;
		const here = await placeOf(loc);
		// A later turn may have overtaken this one.
		if (view?.lastLocation !== loc) return;
		onPlace?.(
			asked?.place ?? here.place,
			asked?.bar ?? here.bar,
			turnsLeft(loc.section?.current ?? 0)
		);
	}

	async function finished(ordinal: number) {
		try {
			if (!view) return;
			const text = await chapterText(view.book, flatToc, ordinal);
			const { href, label } = flatToc[ordinal];
			onChapterFinished?.({ href, ordinal, label, text });
		} catch {
			// A chapter that can't be read just goes without a summary.
		}
	}

	function applyStyles() {
		if (!view?.renderer) return;
		view.renderer.setStyles(bookCss(settings, readColours(), location.origin));
		view.renderer.setAttribute('flow', settings.page === 'pages' ? 'paginated' : 'scrolled');
		const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
		view.renderer.setAttribute('max-inline-size', `${measurePx(settings, rootPx)}px`);
		view.renderer.setAttribute('gap', '6%');
		// The progress bar is 1.75rem taller for touch; that comes out of the blank 48px under the text.
		const taller = matchMedia('(pointer: coarse)').matches ? 1.75 * rootPx : 0;
		view.renderer.setAttribute('margin-bottom', `${Math.max(0, 48 - taller)}px`);
	}

	$effect(() => {
		// Re-apply whenever settings or theme change, so the page updates while the sheet is open.
		void settings.size;
		void settings.font;
		void settings.spacing;
		void settings.margins;
		void settings.page;
		void settings.weight;
		void settings.letters;
		void settings.justify;
		void settings.ownFonts;
		void themeKey;
		requestAnimationFrame(applyStyles);
	});

	/** A saved place can land partway through a line, so scroll back to show that line whole. */
	async function showWholeFirstLine() {
		const renderer = view?.renderer;
		if (!renderer || settings.page !== 'scroll') return;
		const contents = renderer.getContents();
		await Promise.all(contents.map(({ doc }) => doc.fonts?.ready));
		await new Promise(requestAnimationFrame);
		const top = renderer.getBoundingClientRect().top;
		for (const { doc } of contents) {
			const frameTop = doc.defaultView?.frameElement?.getBoundingClientRect().top ?? 0;
			const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
			const range = doc.createRange();
			while (walker.nextNode()) {
				if (!walker.currentNode.textContent?.trim()) continue;
				range.selectNodeContents(walker.currentNode);
				for (const line of range.getClientRects()) {
					if (line.bottom + frameTop <= top + 0.5) continue;
					const cut = top - (line.top + frameTop);
					if (cut > 0) await renderer.scrollToAnchor((renderer.start - cut) / renderer.viewSize);
					return;
				}
			}
		}
	}

	onMount(() => {
		let cancelled = false;
		(async () => {
			try {
				// Untyped vendor module; the parts Longshelf uses are typed in ./foliate.d.ts.
				await import('../../../../../vendor/foliate-js/view.js');
				if (cancelled) return;
				view = document.createElement('foliate-view') as FoliateView;
				view.style.display = 'block';
				view.style.height = '100%';
				hostEl!.appendChild(view);

				view.addEventListener('load', ((e: CustomEvent<{ doc: Document }>) => {
					const doc = e.detail.doc;
					// Hyphenation (Justify) and language-aware fonts need a language; a section with
					// none takes the book's (spec 010 research R7).
					const lang = view?.book.metadata?.language;
					const bookLang = Array.isArray(lang) ? lang[0] : lang;
					if (
						bookLang &&
						!doc.documentElement.lang &&
						!doc.documentElement.getAttribute('xml:lang')
					)
						doc.documentElement.lang = bookLang;
					doc.addEventListener('keydown', (ev: KeyboardEvent) => onKey?.(ev));
					doc.addEventListener('click', (ev: MouseEvent) => {
						if ((ev.target as Element | null)?.closest('a')) return;
						const frame = doc.defaultView?.frameElement?.getBoundingClientRect();
						const x = (frame?.left ?? 0) + ev.clientX;
						const w = window.innerWidth;
						onTap?.(x < w / 3 ? 'left' : x > (2 * w) / 3 ? 'right' : 'middle');
					});
				}) as EventListener);

				view.addEventListener('relocate', ((e: CustomEvent<FoliateLocation>) => {
					const loc = e.detail;
					const ordinal = loc.tocItem ? flatToc.findIndex((i) => i.href === loc.tocItem!.href) : -1;
					if (ordinal >= 0) {
						// Only the next chapter, not a jump: skipping ahead isn't finishing.
						if (lastOrdinal >= 0 && ordinal === lastOrdinal + 1) finished(lastOrdinal);
						lastOrdinal = ordinal;
					}
					onRelocate?.(loc);
					void reportPlace();
				}) as EventListener);

				const book = await openBook(src);
				if (cancelled) return;
				const listed = book.pageList?.length ? book.pageList : await ncxPageList(book);
				const pages = printPages(listed, (href) => sectionOf(book, href));
				// The engine looks pages up in this list; one it can't use is left out (FR-021).
				book.pageList = pages;
				numbers = new PlaceNumbers(book.sections, pages);
				if (cancelled) return;
				await view.open(book);
				// Fonts and text settings reflow the page around its anchor, and the engine repeats a
				// position a moment after reaching it; only a real move drops the number asked for.
				// Capture runs this before the engine reports the new place.
				view.renderer.addEventListener(
					'relocate',
					(e) => {
						if (!asked) return;
						const { reason } = (e as CustomEvent<{ reason?: string }>).detail;
						if (reason === 'anchor') asked.at = screenAt();
						else if (reason !== 'container-scroll' || Math.abs(screenAt() - asked.at) >= 1)
							asked = null;
					},
					{ capture: true }
				);
				flatToc = flattenToc(view.book.toc ?? []);
				applyStyles();
				if (startCfi) {
					await view.init({ lastLocation: startCfi });
					await showWholeFirstLine();
				} else if (startHref && view.book.resolveHref?.(startHref)) await view.goTo(startHref);
				else if (startFraction) await view.goToFraction(startFraction);
				else await view.init({ showTextStart: true });
				onReady?.({
					toc: view.book.toc ?? [],
					goTo: (href) => view!.goTo(href),
					goToFraction: (f) => view!.goToFraction(f)
				});
			} catch (err) {
				onError?.(err instanceof Error ? err.message : 'The book could not be opened.');
			}
		})();
		return () => {
			cancelled = true;
			view?.close();
			view?.remove();
		};
	});

	/** What the book counts in, and how many there are. */
	export function counted(): { kind: PlaceKind; total: string } | undefined {
		return numbers ? { kind: numbers.kind, total: numbers.totalText } : undefined;
	}
	/** The engine drops a jump, without a word, while a page turn is settling: ask again until it moves. */
	async function jump(go: () => Promise<void>): Promise<boolean> {
		const { renderer } = view!;
		let moved = false;
		const seen = (e: Event) => {
			if ((e as CustomEvent<{ reason?: string }>).detail.reason === 'navigation') moved = true;
		};
		renderer.addEventListener('relocate', seen);
		for (let tries = 0; tries < 30; tries++) {
			await go();
			if (moved) break;
			await new Promise((done) => setTimeout(done, 75));
		}
		renderer.removeEventListener('relocate', seen);
		return moved;
	}
	/** Back to an exact place left by a jump. False if it didn't get there. */
	export async function goBack(cfi: string): Promise<boolean> {
		return !!view && jump(() => view!.goTo(cfi));
	}
	/** The file a page or location is in, and where its words start there. */
	function wordsOf(target: Target): { index: number; anchor: (doc: Document) => Range } {
		if ('page' in target) {
			// The page's own first words: its marker can fall at the very end of the screen before.
			const { index, anchor } = view!.book.resolveHref!(target.page.href)!;
			return {
				index,
				anchor: (doc) => {
					const marker = anchor(doc);
					return firstLetter(doc, firstText(doc, typeof marker === 'number' ? null : marker));
				}
			};
		}
		const { index, fraction } = numbers!.sectionAt(target.location);
		// The first location is the very start; any other is its middle, so it's sure to be on the screen.
		if (target.location === 1) return { index, anchor: (doc) => firstLetter(doc, firstText(doc)) };
		return { index, anchor: (doc) => firstLetter(doc, sentenceStart(textAt(doc, fraction))) };
	}
	/** Open a page or location, and show the number asked for while it's on the screen. */
	async function open(target: Target, place: Place, bar?: number) {
		const mine = ++jumps;
		const moved = await jump(() => view!.renderer.goTo(wordsOf(target)));
		// A later move has taken over.
		if (!moved || mine !== jumps) return moved;
		asked = { place, bar, at: screenAt() };
		await reportPlace();
		return true;
	}
	/** Go to a typed page or location. False if it's no place in this book. */
	export async function goToNumber(typed: string): Promise<boolean> {
		const target = numbers?.find(typed);
		if (!target || !view || !numbers) return false;
		if ('page' in target) await open(target, numbers.page(target.page.label, target.page.index));
		else await open(target, numbers.location(target.location), numbers.barAt(target.location));
		return true;
	}
	/** Whether the reader still sits where the last drag or Go to landed (spec 014 FR-010). */
	export function atLanding(): boolean {
		return asked !== null;
	}

	/** What the progress bar needs to say where a drag would land (spec 014). */
	export function scrub(): Scrub | undefined {
		if (!view || !numbers) return undefined;
		const { book } = view;
		const toc = book.toc ?? [];
		const n = numbers;
		// Where each contents entry starts. Several in one file are spread through it until counted.
		const byFile = new Map<number, Chapter[]>();
		for (const item of flatToc) {
			const index = item.href ? sectionOf(book, item.href) : undefined;
			if (index !== undefined) byFile.set(index, [...(byFile.get(index) ?? []), item]);
		}
		let starts = [...byFile].flatMap(([index, items]) => {
			const from = n.sectionStart(index);
			const size = n.sectionStart(index + 1) - from;
			return items.map((item, i) => ({
				at: from + (size * i) / items.length,
				href: item.href,
				label: placeLabel(toc, item),
				shared: items.length > 1
			}));
		});
		const inOrder = () => (starts = starts.sort((a, b) => a.at - b.at));
		inOrder();
		let counting = false;
		async function count() {
			if (counting) return;
			counting = true;
			for (const start of starts.filter((s) => s.shared)) {
				const at = await view?.getCFIProgress(start.href);
				if (at) start.at = at.fraction;
			}
			inOrder();
		}
		return {
			spots: n.spots(),
			begin: () => void count(),
			chapterAt: ({ through }) => starts.findLast((s) => s.at <= through + 1e-9)?.label ?? '',
			async peek({ target }) {
				const { index, anchor } = wordsOf(target);
				const doc = await book.sections[index].createDocument();
				const start = anchor(doc);
				const item = view?.getProgressOf(index, start).tocItem;
				return { words: wordsFrom(doc, start), chapter: item ? placeLabel(toc, item) : undefined };
			},
			go: ({ target, place, at }) => open(target, place, n.kind === 'location' ? at : undefined)
		};
	}
	/**
	 * The number each contents entry starts at, by its link. Every file has to be unpacked to count
	 * it, so each goes into `out` as it's found. One that can't be found is left out.
	 */
	export async function chapterNumbers(out: Map<string, string>): Promise<void> {
		if (!view || !numbers) return;
		const docs = new Map<number, Promise<Document>>();
		for (const { href } of flatToc) {
			try {
				const target = href ? view.book.resolveHref?.(href) : null;
				if (!target || target.index < 0) continue;
				if (numbers.kind === 'location') {
					const at = href.includes('#')
						? await view.getCFIProgress(href)
						: { fraction: numbers.sectionStart(target.index) };
					if (at) out.set(href, numbers.location(numbers.locationAt(at.fraction)).number);
					continue;
				}
				let doc = docs.get(target.index);
				if (!doc) docs.set(target.index, (doc = view.book.sections[target.index].createDocument()));
				const start = target.anchor(await doc);
				const range = firstText(await doc, typeof start === 'number' ? null : start);
				const label = view.getProgressOf(target.index, range).pageItem?.label ?? undefined;
				const { margin } = numbers.page(label, target.index);
				if (margin) out.set(href, margin);
			} catch {
				// No number for this one (US3 scenario 2).
			}
		}
	}
	export function next() {
		return view?.goRight();
	}
	export function prev() {
		return view?.goLeft();
	}
</script>

<div class="reader-host" bind:this={hostEl}></div>

<style>
	.reader-host {
		position: absolute;
		inset: 0;
	}
</style>
