<!--
	Rich header search combobox (spec 012, approved mock design-mocks/search-autocomplete.html):
	- Quiet until 2 characters are typed (FR-002).
	- Desktop (>40rem): wide Raised Paper popover right-aligned beneath the header search pill (FR-003).
	- Phone (<=40rem): promotes the same input into a full-screen search sheet with a pinned top bar
	  and plain Cancel button so the mobile keyboard stays open and results never get crushed (FR-004).
	- Groups: Writers (up to 3) then Books (up to 5), plus a keyboard-selectable "See all" footer.
	- Offline parity (FR-010): runs locally on the browser catalogue with zero network calls.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { writerParam } from '#lib/library/writer-address.ts';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Check from '@lucide/svelte/icons/check';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import type { Author, Book, ReadStatus } from '@longshelf/shared/library';
	import Cover from '#lib/components/Cover.svelte';
	import { library } from '#lib/library/index.ts';
	import { languageName } from '#lib/library/format.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { librarySuggest, MIN_QUERY_CHARS, type WriterEntry } from '#lib/search/suggest.ts';

	export interface AutocompleteSampleData {
		books: Book[];
		authors: WriterEntry[];
		statuses?: Record<string, ReadStatus>;
		offline?: boolean;
		downloadedIds?: ReadonlySet<string>;
	}

	let {
		query = '',
		/** Optional static dataset for the /design catalogue; live app uses `library`. */
		sampleData = null,
		initialOpen = false,
		initialActive = -1,
		/** Render the popover in normal flow inside /design StatesGrid cells. */
		inlinePanel = false
	}: {
		query?: string;
		sampleData?: AutocompleteSampleData | null;
		initialOpen?: boolean;
		initialActive?: number;
		inlinePanel?: boolean;
	} = $props();

	const uid = $props.id();
	const PHONE_MQ = '(max-width: 40rem)';

	let inputEl = $state<HTMLInputElement>();
	let boxEl = $state<HTMLDivElement>();
	let value = $state(untrack(() => query));
	let open = $state(untrack(() => initialOpen));
	let sheetOpen = $state(false);
	let activeIndex = $state(untrack(() => initialActive));
	let isPhone = $state(false);

	// Sync `value` only when the route's `?q=` prop actually changes, never clobbering user input.
	let lastQuery = untrack(() => query);
	$effect(() => {
		if (query !== lastQuery) {
			lastQuery = query;
			value = query;
		}
	});

	// If a reader focused or started typing before hydration finished, pick up their text cleanly.
	onMount(() => {
		if (!inputEl) return;
		if (inputEl.value && inputEl.value !== value) {
			value = inputEl.value;
			openFromInteraction();
		} else if (document.activeElement === inputEl) {
			openFromInteraction();
		}
	});

	// Track phone breakpoint in the browser; never enter sheet mode on desktop.
	$effect(() => {
		if (typeof window === 'undefined' || !window.matchMedia) return;
		const mq = window.matchMedia(PHONE_MQ);
		const update = () => {
			isPhone = mq.matches;
			if (!mq.matches) sheetOpen = false;
		};
		update();
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	});

	// Keep the page underneath from scrolling while the phone sheet is open.
	$effect(() => {
		if (typeof document === 'undefined' || !sheetOpen || !isPhone) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = prev;
		};
	});

	// Close the popover or sheet cleanly after route navigations (ignore initial hydration 'enter').
	afterNavigate(({ type }) => {
		if (type === 'enter') return;
		open = false;
		sheetOpen = false;
		activeIndex = -1;
	});

	// Lazy-load the browser catalogue and writer list on first focus or input (zero impact on SSR/first paint).
	let loaded = $state(false);
	let loading = false;
	let loadedBooks = $state<Book[]>([]);
	let loadedAuthors = $state<WriterEntry[]>([]);
	let statusMap = $state<Record<string, ReadStatus>>({});

	async function ensureLoaded() {
		if (sampleData || loaded || loading) return;
		loading = true;
		try {
			const [books, authors] = await Promise.all([library.allBooks(), library.authors()]);
			loadedBooks = books;
			loadedAuthors = authors;
			loaded = true;
		} catch {
			// Quiet fallback when offline without a cached catalogue.
		} finally {
			loading = false;
		}
	}

	const booksSource = $derived(sampleData ? sampleData.books : loadedBooks);
	const authorsSource = $derived(sampleData ? sampleData.authors : loadedAuthors);
	const dataReady = $derived(Boolean(sampleData) || loaded);
	const offline = $derived(sampleData?.offline ?? connection().offline);
	const downloaded = $derived(sampleData?.downloadedIds ?? onDevice());

	const suggest = $derived(dataReady ? librarySuggest(booksSource, authorsSource) : null);
	const result = $derived(suggest ? suggest(value) : null);
	const hasEnoughChars = $derived(value.trim().length >= MIN_QUERY_CHARS);
	const hasMatches = $derived(
		Boolean(result && (result.writers.length > 0 || result.books.length > 0))
	);
	const showSheet = $derived(!inlinePanel && isPhone && sheetOpen);
	const showDesktopPopover = $derived(
		(inlinePanel || !isPhone) && open && hasEnoughChars && dataReady
	);
	const showResultsArea = $derived(
		showDesktopPopover || (showSheet && hasEnoughChars && dataReady)
	);

	// Refresh reading statuses for the at most 5 visible book suggestions.
	$effect(() => {
		if (sampleData || !result?.books.length) return;
		let live = true;
		const ids = result.books.map((b) => b.book.id);
		Promise.all(ids.map(async (id) => [id, await library.status(id)] as const))
			.then((entries) => {
				if (live) statusMap = Object.fromEntries(entries);
			})
			.catch(() => {});
		return () => {
			live = false;
		};
	});

	function statusOf(bookId: string): ReadStatus {
		if (sampleData) return sampleData.statuses?.[bookId] ?? { kind: 'unread' };
		return statusMap[bookId] ?? { kind: 'unread' };
	}

	/** "JA" for "Austen, Jane"; one letter for a single name (matches AuthorList.svelte). */
	function initials(a: Author): string {
		const [last, first] = a.sort.split(',').map((x) => x.trim());
		return first ? `${first[0]}${last[0]}` : (last[0] ?? '');
	}

	function bookMeta(book: Book): string {
		const author = book.authors.map((a) => a.name).join(', ') || 'Unknown author';
		const year = book.firstYear ?? book.pubYear;
		const lang = languageName(book.language);
		const nonEnglish = lang && lang !== 'English' ? lang : undefined;
		return [author, year, nonEnglish].filter(Boolean).join(' · ');
	}

	function searchUrl(q: string): string {
		return `${resolve('/search')}?q=${encodeURIComponent(q)}`;
	}

	// Flat keyboard option list matching visual order: Writers, Books, then See all.
	const options = $derived.by(() => {
		if (!result || !hasMatches) return [] as { id: string; href: string }[];
		const list: { id: string; href: string }[] = [];
		for (const w of result.writers) {
			list.push({
				id: `${uid}-opt-${list.length}`,
				href: resolve('/library/authors/[id]', { id: writerParam(w.author) })
			});
		}
		for (const b of result.books) {
			list.push({
				id: `${uid}-opt-${list.length}`,
				href: resolve('/book/[id]', { id: b.book.id })
			});
		}
		list.push({
			id: `${uid}-opt-${list.length}`,
			href: searchUrl(result.query)
		});
		return list;
	});

	const activeOption = $derived(
		activeIndex >= 0 && activeIndex < options.length ? options[activeIndex] : null
	);

	// Polite screen-reader summary of current suggestion counts.
	const liveMessage = $derived.by(() => {
		if (!showResultsArea || !result) return '';
		if (!hasMatches) return `No writers or books match ${result.query}.`;
		const w = result.writers.length;
		const b = result.books.length;
		const parts: string[] = [];
		if (w) parts.push(`${w} ${w === 1 ? 'writer' : 'writers'}`);
		if (b) parts.push(`${b} ${b === 1 ? 'book' : 'books'}`);
		return `${parts.join(' and ')} suggested.`;
	});

	function closeAll() {
		open = false;
		sheetOpen = false;
		activeIndex = -1;
	}

	function openFromInteraction() {
		void ensureLoaded();
		if (isPhone || (typeof window !== 'undefined' && window.matchMedia(PHONE_MQ).matches)) {
			isPhone = true;
			sheetOpen = true;
		}
		open = true;
	}

	function handleInput() {
		void ensureLoaded();
		open = true;
		if (isPhone) sheetOpen = true;
		activeIndex = -1;
	}

	function clearQuery() {
		value = '';
		activeIndex = -1;
		if (!isPhone) open = false;
		inputEl?.focus();
	}

	function cancelSheet() {
		closeAll();
		inputEl?.blur();
	}

	function scrollActiveIntoView(id: string) {
		if (typeof document === 'undefined') return;
		document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			if (!showResultsArea || !options.length) return;
			e.preventDefault();
			activeIndex = (activeIndex + 1) % options.length;
			scrollActiveIntoView(options[activeIndex].id);
		} else if (e.key === 'ArrowUp') {
			if (!showResultsArea || !options.length) return;
			e.preventDefault();
			activeIndex = activeIndex <= 0 ? options.length - 1 : activeIndex - 1;
			scrollActiveIntoView(options[activeIndex].id);
		} else if (e.key === 'Escape') {
			if (open || sheetOpen) {
				e.preventDefault();
				closeAll();
			}
		} else if (e.key === 'Enter' && activeOption) {
			e.preventDefault();
			const target = activeOption.href;
			closeAll();
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved path from options
			void goto(target);
		}
	}

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		const q = value.trim();
		closeAll();
		if (!q) {
			void goto(resolve('/search'));
			return;
		}
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved path plus query
		void goto(searchUrl(q));
	}

	function handleFocusOut(e: FocusEvent) {
		if (isPhone) return;
		const next = e.relatedTarget as Node | null;
		if (next && boxEl?.contains(next)) return;
		open = false;
		activeIndex = -1;
	}

	function handleWindowPointerDown(e: PointerEvent) {
		if (!open || isPhone) return;
		if (boxEl && !boxEl.contains(e.target as Node)) {
			open = false;
			activeIndex = -1;
		}
	}

	const footIdx = $derived(result ? result.writers.length + result.books.length : -1);
	const footerLabel = $derived.by(() => {
		if (!result) return '';
		if (result.totalBooks === 0) return `Search for “${result.query}”`;
		const count = result.totalBooks === 1 ? '1 result' : `all ${result.totalBooks} results`;
		return `See ${count} for “${result.query}”`;
	});
</script>

<svelte:window onpointerdown={handleWindowPointerDown} />

<div class="search-shell" class:inline-shell={inlinePanel}>
	<div
		bind:this={boxEl}
		class="search-box"
		class:sheet={showSheet}
		role={showSheet ? 'dialog' : undefined}
		aria-modal={showSheet ? 'true' : undefined}
		aria-label={showSheet ? 'Search' : undefined}
		onfocusout={handleFocusOut}
	>
		<form
			class="search-form"
			class:sheet-top={showSheet}
			role="search"
			action={resolve('/search')}
			onsubmit={handleSubmit}
		>
			<div class="search-field">
				<Search class="search-icon size-5 shrink-0 text-text-muted" aria-hidden="true" />
				<label class="sr-only" for="{uid}-input">Search</label>
				<input
					bind:this={inputEl}
					id="{uid}-input"
					class="search-input"
					type="search"
					name="q"
					role="combobox"
					aria-autocomplete="list"
					aria-expanded={showResultsArea && hasMatches}
					aria-controls={showResultsArea && hasMatches ? `${uid}-listbox` : undefined}
					aria-activedescendant={showResultsArea && activeOption ? activeOption.id : undefined}
					autocomplete="off"
					spellcheck="false"
					placeholder="Search"
					bind:value
					onfocus={openFromInteraction}
					onclick={openFromInteraction}
					oninput={handleInput}
					onkeydown={handleKeydown}
				/>
				{#if value.length > 0}
					<button
						type="button"
						class="clear-btn"
						aria-label="Clear search"
						onmousedown={(e) => e.preventDefault()}
						onclick={clearQuery}
					>
						<X class="size-4" aria-hidden="true" />
					</button>
				{/if}
			</div>
			{#if showSheet}
				<button type="button" class="cancel-btn" onclick={cancelSheet}>Cancel</button>
			{/if}
		</form>

		{#if showResultsArea && result}
			<div
				class="panel"
				class:popover={!showSheet}
				class:inline-panel={inlinePanel}
				class:sheet-body={showSheet}
			>
				{#if offline}
					<div class="offline-line">
						<CloudOff class="icon-sm" aria-hidden="true" />
						<span><b>Offline.</b> Books on this device open now.</span>
					</div>
				{/if}

				{#if !hasMatches}
					<div class="empty-state">
						<p class="empty-lead">No writers or books match “{result.query}”.</p>
						<p>Try part of a title, a writer’s name, or a tag.</p>
					</div>
				{:else}
					<div id="{uid}-listbox" class="listbox" role="listbox" aria-label="Search suggestions">
						<div class="panel-scroll" role="none">
							{#if result.writers.length > 0}
								<div class="group" role="group" aria-labelledby="{uid}-grp-writers">
									<div class="group-label" id="{uid}-grp-writers">Writers</div>
									<ul class="opt-list" role="none">
										{#each result.writers as entry, i (entry.author.id)}
											{@const optId = `${uid}-opt-${i}`}
											{@const selected = activeIndex === i}
											<li role="none">
												<a
													id={optId}
													class="opt-link is-writer"
													role="option"
													tabindex="-1"
													aria-selected={selected}
													href={resolve('/library/authors/[id]', { id: writerParam(entry.author) })}
													onmousedown={(e) => e.preventDefault()}
													onclick={closeAll}
												>
													{#if entry.author.portrait}
														<img
															class="portrait"
															src={entry.author.portrait.url}
															alt=""
															loading="lazy"
														/>
													{:else}
														<span class="initials" aria-hidden="true">
															{initials(entry.author)}
														</span>
													{/if}
													<span class="row-body">
														<span class="row-main">
															<span class="row-title">{entry.author.name}</span>
															{#if entry.author.lifeDates}
																<span class="row-sub">{entry.author.lifeDates}</span>
															{/if}
														</span>
														<span class="row-side">
															<span class="status-count">
																{entry.bookCount}
																{entry.bookCount === 1 ? 'book' : 'books'}
															</span>
														</span>
													</span>
												</a>
											</li>
										{/each}
									</ul>
								</div>
							{/if}

							{#if result.books.length > 0}
								<div class="group" role="group" aria-labelledby="{uid}-grp-books">
									<div class="group-label" id="{uid}-grp-books">Books</div>
									<ul class="opt-list" role="none">
										{#each result.books as item, i (item.book.id)}
											{@const idx = result.writers.length + i}
											{@const optId = `${uid}-opt-${idx}`}
											{@const selected = activeIndex === idx}
											{@const here = downloaded.has(item.book.id)}
											{@const away = offline && !here}
											{@const status = statusOf(item.book.id)}
											<li role="none">
												<a
													id={optId}
													class="opt-link is-book"
													class:away
													role="option"
													tabindex="-1"
													aria-selected={selected}
													href={resolve('/book/[id]', { id: item.book.id })}
													onmousedown={(e) => e.preventDefault()}
													onclick={closeAll}
												>
													<span class="cover-slot" aria-hidden="true">
														<Cover book={item.book} {away} />
													</span>
													<span class="row-body">
														<span class="row-main">
															<span class="row-title">{item.book.title}</span>
															<span class="row-sub">{bookMeta(item.book)}</span>
														</span>
														{#if item.tagOnly || status.kind !== 'unread' || offline}
															<span class="row-side">
																{#if item.tagOnly}
																	<span class="status-tag">Tag matches</span>
																{:else if status.kind === 'in-progress'}
																	<span class="status-progress">
																		{Math.round(status.percent)}% read
																	</span>
																{:else if status.kind === 'finished'}
																	<span class="status-finished">Finished</span>
																{/if}
																{#if offline}
																	{#if here}
																		<span class="status-offline here">
																			<Check class="icon-xs" aria-hidden="true" />On this device
																		</span>
																	{:else}
																		<span class="status-offline">
																			<CloudOff class="icon-xs" aria-hidden="true" />Needs a
																			connection
																		</span>
																	{/if}
																{/if}
															</span>
														{/if}
													</span>
												</a>
											</li>
										{/each}
									</ul>
								</div>
							{/if}
						</div>

						<div class="panel-foot" role="none">
							<!-- eslint-disable svelte/no-navigation-without-resolve -- resolved path plus query -->
							<a
								id="{uid}-opt-{footIdx}"
								class="see-all"
								role="option"
								tabindex="-1"
								aria-selected={activeIndex === footIdx}
								href={searchUrl(result.query)}
								onmousedown={(e) => e.preventDefault()}
								onclick={closeAll}
							>
								<!-- eslint-enable svelte/no-navigation-without-resolve -->
								<span>{footerLabel}</span>
								<ArrowRight class="size-4 shrink-0" aria-hidden="true" />
							</a>
						</div>
					</div>
				{/if}
			</div>
		{:else if showSheet}
			<div class="sheet-body" aria-hidden="true"></div>
		{/if}
	</div>

	<div class="sr-only" role="status" aria-live="polite">{liveMessage}</div>
</div>

<style>
	.search-shell {
		position: relative;
		flex: 0 1 20rem;
		max-width: 20rem;
		margin-left: auto;
		min-height: var(--r-target);
	}
	@media (max-width: 40rem) {
		.search-shell {
			order: 3;
			flex-basis: 100%;
			max-width: none;
			margin-left: 0;
		}
	}

	.search-shell.inline-shell {
		flex: 1 1 auto;
		max-width: none;
		margin-left: 0;
	}
	.popover.inline-panel {
		position: static;
		width: 100%;
		margin-top: var(--r-space-2);
	}

	.search-box {
		position: relative;
		width: 100%;
	}

	.search-box.sheet {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		flex-direction: column;
		background-color: var(--r-bg);
		background-image: var(--r-grain);
	}

	.search-form {
		display: flex;
		align-items: center;
		gap: var(--r-space-2);
		width: 100%;
	}
	.search-form.sheet-top {
		flex: none;
		padding: var(--r-space-3) var(--r-space-4);
		border-bottom: 1px solid var(--r-border);
		background-color: var(--r-bg);
	}

	.search-field {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 0.55rem;
		height: var(--r-target);
		padding: 0 0.35rem 0 0.95rem;
		border-radius: var(--r-radius-pill);
		border: 1px solid var(--r-control);
		background: var(--r-raised);
	}
	.search-field:focus-within {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}

	.search-input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		font-family: var(--r-font-ui);
		font-size: var(--r-text-base);
		line-height: var(--r-leading-body);
		color: var(--r-text);
		outline: none;
	}
	.search-input::placeholder {
		color: var(--r-text-muted);
		opacity: 1;
	}
	.search-input::-webkit-search-cancel-button {
		-webkit-appearance: none;
		appearance: none;
	}

	.clear-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		flex: none;
		border: 0;
		border-radius: var(--r-radius-pill);
		background: transparent;
		color: var(--r-text-muted);
		cursor: pointer;
	}
	.clear-btn:hover {
		background: var(--r-surface);
		color: var(--r-ink);
	}

	.cancel-btn {
		flex: none;
		min-height: var(--r-target);
		padding: 0 var(--r-space-2);
		border: 0;
		border-radius: var(--r-radius-sm);
		background: transparent;
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-ink);
		cursor: pointer;
	}
	.cancel-btn:hover {
		color: var(--r-accent);
	}

	/* Desktop wide anchored popover */
	.popover {
		position: absolute;
		top: calc(100% + var(--r-space-2));
		right: 0;
		width: min(34rem, calc(100vw - 2rem));
		max-height: min(44rem, calc(100vh - 6rem));
		display: flex;
		flex-direction: column;
		background: var(--r-raised);
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		box-shadow: var(--r-shadow-cover);
		z-index: 40;
		overflow: hidden;
	}

	.sheet-body {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.listbox {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}

	.panel-scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}

	.offline-line {
		flex: none;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.65rem 1.125rem;
		border-bottom: 1px solid var(--r-border);
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.offline-line b {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
	}
	.offline-line :global(.icon-sm) {
		width: 0.95rem;
		height: 0.95rem;
		flex: none;
	}

	.group {
		padding: var(--r-space-1) 0 0.2rem;
	}
	.group + .group {
		border-top: 1px solid var(--r-border);
		padding-top: 0.45rem;
	}

	.group-label {
		padding: 0.35rem 1.125rem 0.2rem;
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
		letter-spacing: 0.01em;
	}

	.opt-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.opt-list li {
		max-inline-size: none;
	}

	.opt-link {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		padding: 0.42rem 1.125rem;
		min-height: 3.15rem;
		text-decoration: none;
		color: var(--r-text);
	}
	.opt-link.is-book {
		padding: 0.45rem 1.125rem;
		min-height: 4rem;
	}
	.opt-link:hover {
		background: var(--r-surface);
	}
	.opt-link[aria-selected='true'] {
		background: var(--r-accent-surface);
	}
	.opt-link:hover .row-title,
	.opt-link[aria-selected='true'] .row-title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}

	.portrait,
	.initials {
		width: 2rem;
		aspect-ratio: 4 / 5;
		flex: none;
		border-radius: var(--r-radius-sm);
		background: var(--r-surface);
	}
	.portrait {
		display: block;
		object-fit: cover;
		object-position: top;
	}
	.initials {
		display: grid;
		place-items: center;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-title);
		color: var(--r-text-muted);
		border: 1px solid var(--r-border);
	}

	.cover-slot {
		width: 2.25rem;
		flex: none;
		display: block;
	}

	.opt-link.away .row-title {
		color: var(--r-text-muted);
	}

	.row-body {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--r-space-1) var(--r-space-4);
	}

	.row-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.row-title {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-base);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
		display: -webkit-box;
		-webkit-line-clamp: 1;
		line-clamp: 1;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.row-sub {
		font-size: var(--r-text-xs);
		line-height: 1.4;
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.row-side {
		flex: none;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.15rem;
		text-align: right;
		font-size: var(--r-text-xs);
		line-height: 1.35;
		font-variant-numeric: tabular-nums;
	}

	.status-progress {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
	}
	.status-finished,
	.status-count {
		color: var(--r-text-muted);
	}
	.status-tag {
		color: var(--r-accent);
	}
	.status-offline {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--r-text-muted);
	}
	.status-offline.here {
		color: var(--r-ink);
	}
	.status-offline :global(.icon-xs) {
		width: 0.85rem;
		height: 0.85rem;
		flex: none;
	}

	.panel-foot {
		flex: none;
		border-top: 1px solid var(--r-border);
		background: var(--r-raised);
	}
	.sheet .panel-foot {
		background: transparent;
	}

	.see-all {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--r-space-3);
		min-height: 3rem;
		padding: 0.65rem 1.125rem;
		text-decoration: none;
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-ink);
		font-variant-numeric: tabular-nums;
	}
	.see-all:hover {
		background: var(--r-surface);
		color: var(--r-accent);
	}
	.see-all[aria-selected='true'] {
		background: var(--r-accent-surface);
		color: var(--r-accent);
	}

	.empty-state {
		padding: var(--r-space-6) 1.25rem;
	}
	.empty-lead {
		font-family: var(--r-font-reading);
		font-size: 1.0625rem;
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
		margin-bottom: var(--r-space-1);
	}
	.empty-state p:last-child {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		max-width: 34ch;
	}

	/* Phone sheet row density: keep "See all" immediately below short lists, pinned when scrolling */
	.sheet .panel-scroll {
		flex: 0 1 auto;
	}
	.sheet .offline-line,
	.sheet .group-label,
	.sheet .see-all {
		padding-inline: var(--r-space-4);
	}
	.sheet .opt-link {
		padding: 0.55rem var(--r-space-4);
	}
	.sheet .opt-link.is-book .row-body {
		flex-direction: column;
		align-items: flex-start;
		gap: 0.2rem;
	}
	.sheet .opt-link.is-book .row-side {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--r-space-1) var(--r-space-3);
		text-align: left;
	}
	.sheet .row-title {
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}
	.sheet .see-all {
		min-height: 3.25rem;
	}
</style>
