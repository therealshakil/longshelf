<!--
	The reader (spec 002 US2). Matches design-mocks/reader.html: a typeset page first, controls
	second. A tap in the middle of the page, or Escape, hides or shows the bars; in page mode the
	edges turn pages. Text settings apply to every book on this device.
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import Reader, { type Scrub } from '#lib/reader/Reader.svelte';
	import type { FoliateLocation, ReaderApi } from '#lib/reader/foliate.d.ts';
	import { placeLabel } from '#lib/reader/chapters.ts';
	import type { Place, Spot } from '#lib/reader/place-numbers.ts';
	import {
		isPending,
		loadPlace,
		loadSettings,
		savePlace,
		saveSettings
	} from '#lib/reader/settings.ts';
	import ReaderChrome from '#lib/components/ReaderChrome.svelte';
	import KoboNotice from '#lib/components/KoboNotice.svelte';
	import TextPanel from '#lib/components/TextPanel.svelte';
	import ContentsPanel from '#lib/components/ContentsPanel.svelte';
	import ErrorState from '#lib/components/ErrorState.svelte';
	import { deviceName, splitPositions } from '#lib/library/format.ts';
	import { IS_PUBLIC, pageTitle, SYNCS_PLACES } from '#lib/library/index.ts';
	import {
		adoptedPlace,
		chooseOpen,
		fileShaOf,
		fromSaved,
		loadOffered,
		markOffered,
		offerKey,
		placeToOffer,
		startAt,
		THIS_DEVICE
	} from '#lib/reader/places.ts';
	import type { ReadingPosition } from '@longshelf/shared/library';
	import { flushNow, queueSend } from '#lib/reader/outbox.ts';
	import { sendSummary } from '#lib/reader/summaries.ts';
	import { RECAPS_ENABLED } from '#lib/ai/features.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const book = $derived(data.book?.book);
	const positions = $derived(splitPositions(data.book?.positions ?? []));
	const fileSha = $derived(fileShaOf(data.fileUrl));

	// Where to open (spec 004 FR-009, owner 2026-11-27): at the most recently read place, here or
	// on another device. A place further on, in a later chapter, is offered once. Worked out once
	// per book, from the places at open.
	const opening = $derived.by(() => {
		if (!book) return null;
		const all = data.book?.positions ?? [];
		const saved = loadPlace(book.id);
		const here = all.find((p) => p.source === THIS_DEVICE);
		const others = all.filter((p) => p.source !== THIS_DEVICE);
		const choice = chooseOpen(saved ?? here ?? null, all);
		let start, opened: Pick<ReadingPosition, 'percent' | 'href'>;
		let candidates = others;
		if (choice.kind === 'adopt') {
			if (saved) {
				// This device's own place stays on offer, and reaches the mirror before it's replaced.
				if (isPending(saved) && SYNCS_PLACES) void flushNow();
				candidates = [...others, { ...fromSaved(book.id, saved), deviceName: 'This device' }];
			}
			// Keeps the other device's readAt, so adopting is never a move of its own.
			savePlace(book.id, adoptedPlace(choice.from, fileSha));
			start = startAt(choice.from, fileSha);
			opened = choice.from;
		} else {
			start = saved?.cfi
				? { cfi: saved.cfi }
				: saved
					? { href: saved.href || undefined, fraction: saved.percent / 100 }
					: here
						? startAt(here, fileSha)
						: {};
			opened = saved ?? here ?? { percent: 0, href: '' };
		}
		const offer = placeToOffer(opened, candidates, loadOffered(book.id));
		if (offer) markOffered(book.id, offerKey(offer));
		return { choice, start, offer };
	});
	/** The first location reported after opening is where it opened, not a move. */
	let opened = false;

	let settings = $state(loadSettings());
	let hidden = $state(false);
	let textOpen = $state(false);
	let contentsOpen = $state(false);
	let noticeDismissed = $state(false);
	let error = $state<string | null>(null);
	let api = $state<ReaderApi | null>(null);
	let loc = $state<FoliateLocation | null>(null);
	let reader = $state<ReturnType<typeof Reader> | null>(null);
	let topHeight = $state(60);
	let goToOpen = $state(false);
	let place = $state<Place>();
	/** Where that sits on the progress bar, 0 to 1. */
	let bar = $state<number>();
	let scrub = $state.raw<Scrub>();
	/** A move along the bar is being chosen (spec 014). */
	let moving = $state<'drag' | 'keys' | null>(null);
	let turnsLeft = $state<number>();
	/** Where you were before the last run of moves, exactly (spec 013 FR-012, 014 FR-010). */
	let back = $state<{ cfi: string; place: Place }>();
	let counted = $state<ReturnType<NonNullable<typeof reader>['counted']>>();
	const chapterNumbers = new SvelteMap<string, string>();
	let numbering = false;

	// Worked out when Contents first opens, then kept (research R9).
	$effect(() => {
		if (!contentsOpen || !counted || numbering) return;
		numbering = true;
		void reader?.chapterNumbers(chapterNumbers);
	});
	// The bars take the box and a half-made move with them.
	$effect(() => {
		if (!hidden) return;
		goToOpen = false;
		moving = null;
	});

	/** Not offered while you're there already. */
	const backTo = $derived(back && back.cfi !== loc?.cfi ? back.place : undefined);
	/** Where the run of moves in hand began. One ends when a page is turned. */
	let origin: typeof back;
	let pending = 0;
	/** Drag or Go to: Back keeps the place you were reading, however many moves follow. */
	async function move(go: () => Promise<boolean | undefined>): Promise<boolean> {
		const before = origin;
		if (!origin || (!pending && !reader?.atLanding()))
			origin = loc && place ? { cfi: loc.cfi, place: $state.snapshot(place) } : undefined;
		pending++;
		const moved = await go();
		pending--;
		if (moved) back = origin;
		else if (!pending) origin = before;
		return !!moved;
	}
	const goToNumber = (typed: string) => move(async () => reader?.goToNumber(typed));
	const goToSpot = (spot: Spot) => move(async () => scrub?.go(spot));
	async function goBack() {
		if (back && (await reader?.goBack(back.cfi))) back = origin = undefined;
	}

	const fraction = $derived(loc?.fraction ?? (positions.here?.percent ?? 0) / 100);
	const offered = $derived(opening?.offer);
	const chapterLabel = $derived(
		loc?.tocItem ? placeLabel(api?.toc ?? [], loc.tocItem) : (positions.here?.chapterLabel ?? '')
	);
	const showNotice = $derived(!!offered && !noticeDismissed);

	// Offline and not downloaded: a calm message instead of an error (spec 004 FR-005).
	let online = $state(typeof navigator === 'undefined' ? true : navigator.onLine);
	$effect(() => {
		const update = () => (online = navigator.onLine);
		addEventListener('online', update);
		addEventListener('offline', update);
		return () => {
			removeEventListener('online', update);
			removeEventListener('offline', update);
		};
	});
	const offlineAway = $derived(!data.downloaded && !online);

	$effect(() => saveSettings($state.snapshot(settings)));

	// Theme: Paper and Night override the system; Match system leaves it alone.
	const themeKey = $derived(settings.theme);
	$effect(() => {
		const root = document.documentElement;
		if (settings.theme === 'night') root.dataset.theme = 'night';
		else if (settings.theme === 'paper') root.dataset.theme = 'light';
		else delete root.dataset.theme;
	});
	// Anything queued while offline goes now (US4).
	$effect(() => {
		if (RECAPS_ENABLED) void sendSummary(null);
	});

	onDestroy(() => {
		if (typeof document !== 'undefined') delete document.documentElement.dataset.theme;
	});

	function onRelocate(l: FoliateLocation) {
		loc = l;
		if (!book) return;
		const now = new Date().toISOString();
		const percent = Math.round(l.fraction * 1000) / 10;
		const before = loadPlace(book.id);
		// Opening a book reports where it opened; that isn't a move (FR-009). An adopted place
		// from another file gets this file's exact place, keeping its time.
		const first = !opened;
		opened = true;
		if (before?.cfi === l.cfi) return;
		if (first && before) {
			savePlace(book.id, { ...before, cfi: l.cfi, ...(fileSha ? { fileSha256: fileSha } : {}) });
			return;
		}
		const further = !before || percent >= before.furthestPercent;
		savePlace(book.id, {
			cfi: l.cfi,
			fraction: l.fraction,
			chapterLabel: l.tocItem?.label ?? '',
			savedAt: now,
			href: l.tocItem?.href ?? '',
			percent,
			furthestPercent: further ? percent : before.furthestPercent,
			furthestHref: further ? (l.tocItem?.href ?? '') : before.furthestHref,
			...(fileSha ? { fileSha256: fileSha } : {}),
			readAt: now,
			syncedAt: before?.syncedAt ?? null
		});
		if (SYNCS_PLACES) queueSend();
	}

	// Keyboard page turning: arrows and Page Up/Down, unless a panel is open or a field has focus.
	function onKey(e: KeyboardEvent) {
		if (textOpen || contentsOpen || e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'Escape') {
			// With a move half made or the box open, Escape only ends that.
			if (moving) moving = null;
			else if (goToOpen) goToOpen = false;
			else hidden = !hidden;
			return;
		}
		if (moving === 'drag') return;
		const t = e.target as HTMLElement | null;
		if (t?.closest('input, textarea, select, [contenteditable]')) return;
		if (e.key === 'ArrowRight' || e.key === 'PageDown') {
			e.preventDefault();
			reader?.next();
		} else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
			e.preventDefault();
			reader?.prev();
		}
	}

	/** Go to the offered place via move() so Back returns if tapped by mistake. */
	function goToOther() {
		if (!offered) return;
		const target = offered;
		const to = startAt(target, fileSha);
		void move(async () => {
			if (!api) return false;
			try {
				await api.goTo((to.cfi ?? to.href)!);
			} catch {
				await api.goToFraction(target.percent / 100);
			}
			return true;
		});
	}

	function onTap(zone: 'left' | 'middle' | 'right') {
		if (goToOpen) {
			goToOpen = false;
			return;
		}
		if (zone === 'middle' || settings.page === 'scroll') hidden = !hidden;
		else if (zone === 'left') reader?.prev();
		else reader?.next();
	}
</script>

<!-- Captured, so a sheet that Escape is closing still counts as open here. -->
<svelte:window onkeydowncapture={onKey} />

<svelte:head>
	<title>{pageTitle(`${book?.title ?? 'Book'} · Reading`)}</title>
</svelte:head>

{#if !book}
	<main class="mx-auto max-w-[36rem] px-4 py-16">
		<ErrorState
			what="This isn’t on this device yet."
			lost={IS_PUBLIC
				? 'Nothing is lost. Go back to the library to open another book.'
				: 'Nothing is lost. It opens here once it has been downloaded from Calibre.'}
			next={{ label: IS_PUBLIC ? 'Back to the library' : 'Back to Home', href: resolve('/') }}
		/>
	</main>
{:else}
	<ReaderChrome
		title={book.title}
		chapter={chapterLabel}
		at={bar ?? fraction}
		{place}
		{turnsLeft}
		back={backTo}
		bookTotal={counted?.total}
		bind:goToOpen
		onGo={goToNumber}
		{scrub}
		bind:moving
		onScrub={goToSpot}
		onBack={goBack}
		{hidden}
		bind:topHeight
		backHref={resolve('/book/[id]', { id: book.id })}
		onContents={() => (contentsOpen = true)}
		onText={() => (textOpen = true)}
	>
		{#snippet notice()}
			{#if showNotice && offered}
				<KoboNotice
					device={deviceName(offered)}
					chapter={offered.chapterLabel}
					percent={offered.percent}
					onGo={() => {
						goToOther();
						noticeDismissed = true;
					}}
					onStay={() => (noticeDismissed = true)}
				/>
			{/if}
		{/snippet}
	</ReaderChrome>

	<main class="page" style:top="{topHeight}px" aria-label="{book.title}, reading">
		{#if offlineAway}
			<!-- Spec 004 FR-005, approved mock offline-states.html section 3. -->
			<div class="away" role="status">
				<h2>{book.title} isn’t on this device</h2>
				<p>
					You’re offline, so it can’t open now. It will open next time you’re connected, or download
					it then to read it anywhere.
				</p>
				<a class="go" href={resolve('/')}>Back to the library</a>
			</div>
		{:else if !data.fileUrl || error}
			<div class="mx-auto max-w-[36rem] px-4 pt-24">
				<ErrorState
					what={error ? 'This book couldn’t be opened.' : 'This book isn’t on this device yet.'}
					lost="Nothing is lost. Your place is saved."
					next={{ label: 'Back to the book', href: resolve('/book/[id]', { id: book.id }) }}
				/>
			</div>
		{:else}
			{#if !api}
				<p class="opening" role="status">Opening {book.title}…</p>
			{/if}
			<Reader
				bind:this={reader}
				src={data.fileUrl}
				{settings}
				{themeKey}
				startCfi={opening?.start.cfi}
				startHref={opening?.start.href}
				startFraction={opening?.start.fraction}
				onReady={(a) => (api = a)}
				{onRelocate}
				onPlace={(p, at, left) => {
					place = p;
					bar = at;
					turnsLeft = left;
					counted ??= reader?.counted();
					scrub ??= reader?.scrub();
				}}
				{onTap}
				{onKey}
				onChapterFinished={(c) =>
					RECAPS_ENABLED &&
					c.text.length >= 400 &&
					sendSummary({
						bookId: book.id,
						href: c.href,
						chapterLabel: c.label,
						ordinal: c.ordinal,
						text: c.text.slice(0, 200_000)
					})}
				onError={(m) => (error = m)}
			/>
		{/if}
	</main>

	{#if settings.placeNumber && hidden && place?.margin}
		<!-- For the eyes only; the place line says it in words (spec 013 FR-015). -->
		<div class="margin-number" aria-hidden="true">{place.margin}</div>
	{/if}

	<TextPanel bind:open={textOpen} bind:settings />
	<ContentsPanel
		bind:open={contentsOpen}
		title={book.title}
		toc={api?.toc ?? []}
		currentHref={loc?.tocItem?.href}
		{counted}
		numbers={chapterNumbers}
		onPick={(href) => api?.goTo(href)}
	/>
{/if}

<style>
	.away {
		max-width: 28rem;
		margin: 6rem auto 0;
		padding: 2.5rem 1.5rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		text-align: center;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
	}
	.away h2 {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-xl);
		line-height: 1.25;
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.away p {
		color: var(--r-text-muted);
	}
	.away .go {
		display: inline-flex;
		align-items: center;
		min-height: var(--r-target);
		padding: 0.65rem 1.4rem;
		border-radius: var(--r-radius-pill);
		background: var(--r-action);
		color: var(--r-on-accent);
		font-weight: var(--r-weight-strong);
		text-decoration: none;
	}
	.away .go:hover {
		background: var(--r-accent);
	}
	.page {
		position: fixed;
		inset: 3.75rem 0 calc(4.875rem + env(safe-area-inset-bottom));
	}
	.opening {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: grid;
		place-items: center;
		padding: 2rem 1.5rem;
		max-inline-size: none;
		text-align: center;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-base);
		color: var(--r-text-muted);
		pointer-events: none;
	}
	/* The taller bar for touch (ProgressBar.svelte). Reader.svelte takes the same off its blank margin. */
	@media (pointer: coarse) {
		.page {
			bottom: calc(6.625rem + env(safe-area-inset-bottom));
		}
	}
	/* In the space the bottom bar leaves, so the text never moves. */
	.margin-number {
		position: fixed;
		inset: auto 0 calc(1.8rem + env(safe-area-inset-bottom));
		text-align: center;
		font-size: var(--r-text-xs);
		font-variant-numeric: tabular-nums;
		color: var(--r-text-muted);
		pointer-events: none;
	}
</style>
