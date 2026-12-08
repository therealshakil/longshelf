<!--
	The Library is home (spec 011; design-mocks/library-home.html). The owner's library opens on
	Reading, then the tabs; a public library on its line and count, Continue reading (a shelf of covers) once a visitor has
	started a book, then the tabs with Collections first. A tab with nothing in it isn't shown.
	Books is the one list of every book (US2, US3); Read next sits folded at its top (US4).
	Notes about where data comes from sit quietly at the bottom of their tab.
	Downloaded (spec 006 US1): this device's books, read in the browser from its own storage.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import LibraryTabs, { ALL_TABS, type TabId } from '#lib/components/LibraryTabs.svelte';
	import BookGrid from '#lib/components/BookGrid.svelte';
	import BooksShelf from '#lib/components/BooksShelf.svelte';
	import ReadingRows from '#lib/components/ReadingRows.svelte';
	import ContinueShelf from '#lib/components/ContinueShelf.svelte';
	import ReadNextShelf from '#lib/components/ReadNextShelf.svelte';
	import AuthorList from '#lib/components/AuthorList.svelte';
	import CollectionStack from '#lib/components/CollectionStack.svelte';
	import GenreList from '#lib/components/GenreList.svelte';
	import PeriodicalRow from '#lib/components/PeriodicalRow.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import OfflineNote from '#lib/components/OfflineNote.svelte';
	import { IS_PUBLIC, library } from '#lib/library/index.ts';
	import { libraryInfo } from '#lib/library/info.ts';
	import { loadPrefs, savePrefs, type ShelfPrefs } from '#lib/library/prefs.ts';
	import { downloads, list } from '#lib/offline/downloads.ts';
	import { downloadedItems, type DownloadedItem } from '#lib/offline/downloaded.ts';
	import { fileSize } from '#lib/library/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const info = IS_PUBLIC ? libraryInfo() : null;
	const count = (n: number) => n.toLocaleString('en');

	// Owner: Books first. Public: Collections first (spec 011 FR-004). Empty tabs aren't shown.
	const order: TabId[] = IS_PUBLIC
		? ['collections', 'books', 'authors', 'genres', 'downloaded']
		: ['books', 'authors', 'collections', 'genres', 'news', 'downloaded'];
	const tabs = $derived(
		order
			.filter(
				(id) =>
					(id !== 'collections' || data.collections.length > 0) &&
					(id !== 'genres' || data.genres.length > 0) &&
					(id !== 'news' || data.periodicals.length > 0)
			)
			.map((id) => ALL_TABS.find((t) => t.id === id)!)
	);
	const tab = $derived.by((): TabId => {
		const t = page.url.searchParams.get('tab');
		return (
			tabs.find((x) => x.id === t)?.id ??
			(tabs.some((x) => x.id === 'books') && t ? 'books' : tabs[0].id)
		);
	});

	function select(id: TabId) {
		const qs = id === tabs[0].id ? '' : `?tab=${id}`;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved path plus a query
		goto(`${resolve('/')}${qs}`, { replace: true, reset: false });
	}

	// The shelf's order and view, and whether Read next is open: remembered on this device.
	let prefs = $state<ShelfPrefs>(loadPrefs());
	$effect(() => savePrefs($state.snapshot(prefs)));

	// The Downloaded tab: what this device holds, joined to the library (research R2).
	let mine = $state<{ items: DownloadedItem[]; count: number; totalSize: number } | null>(null);
	const mineLine = $derived(
		mine
			? `${mine.count} ${mine.count === 1 ? 'book' : 'books'} · ${fileSize(mine.totalSize)} on this device. Most recently read first.`
			: ''
	);
	$effect(() => {
		const books = new Map(data.all.map((b) => [b.id, b]));
		let live = true;
		const load = async () => {
			const entries = await list();
			const lastRead = new Map(
				await Promise.all(
					entries.map(async (e) => {
						const positions = await library.positions(e.bookId).catch(() => []);
						const latest = positions.reduce<string | null>(
							(m, p) => (!m || p.readAt > m ? p.readAt : m),
							null
						);
						return [e.bookId, latest] as const;
					})
				)
			);
			if (live) mine = downloadedItems(entries, books, lastRead);
		};
		void load();
		downloads.addEventListener('change', load);
		return () => {
			live = false;
			downloads.removeEventListener('change', load);
		};
	});
</script>

<svelte:head>
	<title>{info?.name ?? 'Longshelf'}</title>
</svelte:head>

<main class="lib">
	{#if info}
		<div class="intro">
			<h1>{info.tagline || info.name}</h1>
			<p>
				{count(data.all.length)} books by {count(data.authors.length)} writers, free to read here with
				no account. <a href={resolve('/about')}>About the collection</a>
			</p>
		</div>
		<ContinueShelf items={data.reading} />
	{:else}
		<h1 class="sr-only">Library</h1>
		<ReadingRows items={data.reading} heading="Reading" />
	{/if}

	<LibraryTabs {tabs} current={tab} onSelect={select}>
		{#snippet panel(id)}
			<OfflineNote />
			{#if id === 'books'}
				{#if !info && data.ai}
					<ReadNextShelf
						title="Read next"
						items={data.readNext}
						url="/api/ai/read-next"
						bind:open={prefs.readNextOpen}
					/>
				{/if}
				<BooksShelf books={data.all} statuses={data.statuses} bind:prefs />
			{:else if id === 'authors'}
				<AuthorList authors={data.authors} />
			{:else if id === 'genres'}
				{#if data.genres.length}
					<GenreList genres={data.genres} />
				{:else}
					<EmptyState
						title={data.ai
							? 'No genres yet. They appear here once Longshelf has suggested some.'
							: 'No genres yet. Suggested genres appear here once AI features are switched on.'}
					/>
				{/if}
				{#if data.ai}
					<p class="note">
						Genres are suggested by AI and stay in Longshelf until you promote them to Calibre.
					</p>
				{/if}
			{:else if id === 'collections'}
				<ul class="colls">
					{#each data.collections as shelf (shelf.id)}
						<li><CollectionStack {shelf} /></li>
					{/each}
					{#if data.noCollection}
						<li class="none">
							<b>No collection</b>
							<span class="text-sm text-text-muted">{data.noCollection} books</span>
						</li>
					{/if}
				</ul>
				<p class="note">From Calibre’s Collection column. Longshelf never changes them.</p>
			{:else if id === 'news'}
				{#each data.periodicals as p (p.publication)}
					<section class="pub" aria-labelledby="pub-{p.issues[0]?.id}">
						<header class="pub-h">
							<h2 id="pub-{p.issues[0]?.id}">{p.publication}</h2>
							<span class="text-sm text-text-muted"
								>{p.frequency[0].toUpperCase() + p.frequency.slice(1)} · {p.issues.length} issues downloaded</span
							>
						</header>
						<PeriodicalRow issues={p.issues} label="{p.publication} issues" />
					</section>
				{/each}
				<p class="note">
					Fetched by Calibre’s news downloads. Older issues are removed when Calibre removes them.
				</p>
			{:else if id === 'downloaded'}
				{#if mine && mine.count}
					<p class="mine">
						<span>{mineLine}</span>
						<a href={resolve('/settings/storage')}>Manage storage</a>
					</p>
					<BookGrid
						books={mine.items.map((i) => i.book)}
						statuses={data.statuses}
						bytes={Object.fromEntries(mine.items.map((i) => [i.book.id, i.entry.size]))}
						downloadedTab
						label="Books on this device"
					/>
				{:else if mine}
					<div class="empty">
						<p class="lead">Nothing on this device yet.</p>
						<p>
							Tap the arrow on a book’s page and it’ll be here, ready to read with no connection.
						</p>
					</div>
				{/if}
			{/if}
		{/snippet}
	</LibraryTabs>
</main>

<style>
	.lib {
		padding: 1rem 0 4rem;
	}
	.intro {
		max-width: 46rem;
		padding: 0.25rem 0 1.5rem;
	}
	.intro h1 {
		font-size: var(--r-text-page);
		line-height: var(--r-leading-display);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
		text-wrap: balance;
	}
	.intro p {
		margin-top: 0.75rem;
		max-width: 40rem;
	}
	.intro a {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
	}
	.colls {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 2rem 1.75rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.colls li {
		max-inline-size: none;
	}
	.none {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		border-top: 1px solid var(--r-border);
		padding-top: 0.8rem;
	}
	.none b {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.pub {
		padding: 1.25rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	.pub-h {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 1rem;
		margin-bottom: 0.9rem;
	}
	.pub-h h2 {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
	}
	.mine {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
		margin-bottom: 1.5rem;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.mine a {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
		text-underline-offset: 0.15em;
	}
	.empty {
		max-width: 32rem;
		padding: 0.5rem 0;
	}
	.empty .lead {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		line-height: 1.4;
		color: var(--r-ink);
		margin-bottom: 0.35rem;
	}
	.empty p:not(.lead) {
		color: var(--r-text-muted);
	}
	.note {
		margin-top: 2rem;
		padding-top: 1rem;
		border-top: 1px solid var(--r-border);
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
</style>
