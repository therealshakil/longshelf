<!--
	The Books tab (spec 011 US2, US3): every book on one shelf, ordered by Recent, Title or Author,
	shown as a grid or a list. Both choices are remembered on this device. The rail jumps between
	groups; the corner button returns to the tabs. The switches are words and icons: the chosen one
	is ink with the tabs' oxblood underline (owner, 2026-12-05: quieter).
-->
<script lang="ts">
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import List from '@lucide/svelte/icons/list';
	import type { Book, ReadStatus } from '@longshelf/shared/library';
	import { SHELF_ORDERS, shelfGroups } from '#lib/library/shelf.ts';
	import type { ShelfPrefs } from '#lib/library/prefs.ts';
	import BookGrid from './BookGrid.svelte';
	import BookList from './BookList.svelte';
	import ShelfRail from './ShelfRail.svelte';
	import BackToTop from './BackToTop.svelte';

	let {
		books,
		statuses = {},
		prefs = $bindable()
	}: { books: Book[]; statuses?: Record<string, ReadStatus>; prefs: ShelfPrefs } = $props();

	const groups = $derived(shelfGroups(books, prefs.order));
	const views = [
		{ value: 'grid', label: 'Grid', Icon: LayoutGrid },
		{ value: 'list', label: 'List', Icon: List }
	] as const;
</script>

<div class="tools">
	<span class="count">{books.length} {books.length === 1 ? 'book' : 'books'}</span>
	<fieldset class="seg">
		<legend class="sr-only">Order</legend>
		{#each SHELF_ORDERS as o (o.value)}
			<label>
				<input
					class="sr-only"
					type="radio"
					name="shelf-order"
					value={o.value}
					bind:group={prefs.order}
				/>
				<span>{o.label}</span>
			</label>
		{/each}
	</fieldset>
	<fieldset class="seg icons">
		<legend class="sr-only">View</legend>
		{#each views as v (v.value)}
			<label title={v.label}>
				<input
					class="sr-only"
					type="radio"
					name="shelf-view"
					value={v.value}
					bind:group={prefs.view}
				/>
				<span
					><v.Icon class="size-5" aria-hidden="true" /><span class="sr-only">{v.label}</span></span
				>
			</label>
		{/each}
	</fieldset>
</div>

<div class="shelf">
	{#each groups as g (g.key)}
		<h2 class="group-h" id="books-{g.key}">{g.label}<small>{g.items.length}</small></h2>
		{#if prefs.view === 'list'}
			<BookList books={g.items} {statuses} />
		{:else}
			<BookGrid books={g.items} {statuses} />
		{/if}
	{/each}
	<p class="end">That’s all {books.length} books.</p>
</div>
<ShelfRail {groups} idPrefix="books-" clearOf="#library-tabs" />
<BackToTop target="#library-tabs" />

<style>
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.5rem;
		padding-bottom: 0.25rem;
		border-bottom: 1px solid var(--r-border);
	}
	.count {
		margin-right: auto;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.seg {
		display: flex;
		gap: 1rem;
		border: 0;
		margin: 0;
		padding: 0;
	}
	.seg.icons {
		gap: 0.5rem;
		padding-left: 1rem;
		border-left: 1px solid var(--r-border);
	}
	.seg label > span {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		min-width: 2rem;
		justify-content: center;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		cursor: pointer;
	}
	.seg label > span:hover {
		color: var(--r-ink);
	}
	.seg input:checked + span {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
		box-shadow: inset 0 -2px var(--r-accent);
	}
	.seg input:focus-visible + span {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	/* room for the rail, where there's room to spare */
	@media (min-width: 40rem) {
		.shelf {
			padding-right: 3rem;
		}
	}
	.group-h {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		margin: 1.5rem 0 0.875rem;
		padding-bottom: 0.25rem;
		border-bottom: 1px solid var(--r-border);
		scroll-margin-top: 1rem;
	}
	.group-h small {
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
	}
	.end {
		margin-top: 2.5rem;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
</style>
