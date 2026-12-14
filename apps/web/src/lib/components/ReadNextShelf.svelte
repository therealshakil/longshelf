<!--
	Suggestions from the owner's library (spec 002 US5). Read next sits folded at the top of the
	Books tab (spec 011 FR-008): one line until opened, then a sideways row of title and author,
	with no reason lines. More like this on a book page says why each book is here. Either can be
	hidden for now or for good. The undo line
	stays until the owner leaves or acts again, so nothing has to be caught in time.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { DropdownMenu } from 'bits-ui';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import BookTile from './BookTile.svelte';
	import {
		dismissBook,
		loadSuggestions,
		undoDismissBook,
		type DismissKind,
		type ShelfItem
	} from '#lib/ai/suggestions.ts';

	let {
		title,
		items: initial,
		url,
		variant = 'home',
		open = $bindable(false)
	}: {
		title: string;
		items: ShelfItem[];
		url: string;
		variant?: 'home' | 'book';
		/** Read next only: whether the fold is open. */
		open?: boolean;
	} = $props();

	const headingId = $derived(`${variant}-suggestions-h`);
	let items = $derived(initial);
	let hidden = $state<{ item: ShelfItem; kind: DismissKind; before: ShelfItem[] } | null>(null);
	let problem = $state('');
	let undoButton = $state<HTMLButtonElement | null>(null);
	let latest = 0;

	/** Fill the free place from the server, unless a newer action has started. */
	async function refresh(run: number) {
		const fresh = await loadSuggestions(fetch, url);
		if (run === latest && fresh.length) items = fresh;
	}

	async function hide(item: ShelfItem, kind: DismissKind) {
		const run = ++latest;
		const before = items;
		items = items.filter((i) => i.book.id !== item.book.id);
		hidden = { item, kind, before };
		problem = '';
		await tick();
		undoButton?.focus();
		if (await dismissBook(item.book.id, kind)) return refresh(run);
		if (run !== latest) return;
		items = before;
		hidden = null;
		problem = `Couldn’t hide ${item.book.title}. Check your connection and try again.`;
	}

	async function undo() {
		if (!hidden) return;
		const { item, before } = hidden;
		const run = ++latest;
		problem = '';
		if (!(await undoDismissBook(item.book.id))) {
			if (run === latest) problem = 'Couldn’t undo that. Check your connection and try again.';
			return;
		}
		if (run !== latest) return;
		hidden = null;
		items = before;
		await refresh(run);
	}
</script>

{#snippet body()}
	<p class="notice" role="status">
		{#if problem}
			<span>{problem}</span>
		{:else if hidden}
			<span>
				{hidden.item.book.title}
				{hidden.kind === 'not_now' ? 'hidden for 30 days.' : 'won’t be suggested again.'}
			</span>
		{/if}
		{#if hidden}
			<button bind:this={undoButton} type="button" onclick={undo}>Undo</button>
		{/if}
	</p>
	{#if items.length}
		<ol class="shelf">
			{#each items as item (item.book.id)}
				<li>
					<BookTile
						book={item.book}
						reason={variant === 'book' ? item.reason : undefined}
						size="sm"
					/>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger class="options" aria-label="Options for {item.book.title}">
							<Ellipsis class="size-5" aria-hidden="true" />
						</DropdownMenu.Trigger>
						<DropdownMenu.Portal>
							<DropdownMenu.Content
								forceMount
								align="end"
								sideOffset={4}
								collisionPadding={16}
								onCloseAutoFocus={(e) => {
									if (hidden?.item.book.id === item.book.id) e.preventDefault();
								}}
							>
								{#snippet child({ wrapperProps, props, open })}
									{#if open}
										<div {...wrapperProps} class="pick-wrap">
											<div {...props} class="pick">
												<DropdownMenu.Item class="pick-item" onSelect={() => hide(item, 'not_now')}>
													Not now<small>Hide for 30 days</small>
												</DropdownMenu.Item>
												<DropdownMenu.Item class="pick-item" onSelect={() => hide(item, 'never')}>
													Never suggest<small>Until you undo it</small>
												</DropdownMenu.Item>
											</div>
										</div>
									{/if}
								{/snippet}
							</DropdownMenu.Content>
						</DropdownMenu.Portal>
					</DropdownMenu.Root>
				</li>
			{/each}
		</ol>
	{/if}
{/snippet}

{#if items.length || hidden || problem}
	{#if variant === 'home'}
		<details class="shelf-section fold" bind:open>
			<summary>
				<span class="fold-h" id={headingId}>{title}</span>
				<span class="fold-n"
					>{items.length} {items.length === 1 ? 'suggestion' : 'suggestions'}</span
				>
				<ChevronRight class="chev size-4" aria-hidden="true" />
			</summary>
			{@render body()}
		</details>
	{:else}
		<section class="shelf-section {variant}" aria-labelledby={headingId}>
			<h2 id={headingId}>{title}</h2>
			{@render body()}
		</section>
	{/if}
{/if}

<style>
	.shelf-section {
		min-width: 0;
	}
	.fold {
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--r-border);
	}
	summary {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.75rem;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
		border-radius: var(--r-radius-sm);
	}
	.fold-h {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.fold-n {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	summary :global(.chev) {
		margin-left: auto;
		color: var(--r-text-muted);
	}
	.fold[open] summary :global(.chev) {
		rotate: 90deg;
	}
	/* One sideways row inside the fold. */
	.fold .shelf {
		display: flex;
		gap: 1.25rem;
		overflow-x: auto;
		padding: 0.5rem 0 1.25rem;
		scroll-snap-type: x proximity;
	}
	.fold .shelf li {
		flex: 0 0 7.5rem;
		scroll-snap-align: start;
	}
	h2 {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		margin-bottom: 1rem;
	}
	.book h2 {
		margin-top: 2.5rem;
		padding-bottom: 0.4rem;
		border-bottom: 1px solid var(--r-border);
	}
	.notice {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
		max-inline-size: none;
		margin: -0.35rem 0 1rem;
		font-size: var(--r-text-sm);
		color: var(--r-text);
	}
	.notice:empty {
		display: none;
	}
	.notice button {
		min-height: var(--r-target);
		font-weight: var(--r-weight-strong);
		color: var(--r-accent);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	.shelf {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 1.75rem 1.5rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.book .shelf {
		grid-template-columns: repeat(5, minmax(0, 1fr));
	}
	li {
		position: relative;
		min-width: 0;
		max-inline-size: none;
	}
	li :global(.options) {
		position: absolute;
		z-index: 2;
		top: 0.25rem;
		right: 0.25rem;
		display: grid;
		place-items: center;
		width: var(--r-target);
		height: var(--r-target);
		border-radius: 50%;
		color: var(--r-ink);
		background: color-mix(in oklab, var(--r-bg) 88%, transparent);
		box-shadow: var(--r-shadow-tile);
		opacity: 0;
		cursor: pointer;
	}
	li:is(:hover, :focus-within) :global(.options),
	li :global(.options[data-state='open']) {
		opacity: 1;
	}
	li :global(.options:hover),
	li :global(.options[data-state='open']) {
		background: var(--r-bg);
	}
	.pick {
		width: 13rem;
		padding: 0.3rem;
		background: var(--r-bg);
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-sm);
		box-shadow: var(--r-shadow-cover);
		/* The highlighted item carries the focus ring. */
		outline: none;
	}
	.pick :global(.pick-item) {
		display: block;
		min-height: 2.75rem;
		padding: 0.45rem 0.65rem;
		border-radius: var(--r-radius-sm);
		color: var(--r-ink);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		line-height: 1.25;
		cursor: pointer;
		outline: none;
	}
	.pick :global(.pick-item small) {
		display: block;
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
	}
	.pick :global(.pick-item[data-highlighted]) {
		background: var(--r-surface);
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: calc(var(--r-focus-width) * -1);
	}
	@media (hover: none) {
		li :global(.options) {
			opacity: 1;
		}
	}
	@media (max-width: 64rem) {
		.shelf,
		.book .shelf {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@media (max-width: 40rem) {
		.shelf,
		.book .shelf {
			grid-template-columns: none;
			grid-auto-flow: column;
			grid-auto-columns: 7.5rem;
			overflow-x: auto;
			padding-bottom: 0.5rem;
		}
		.shelf {
			grid-template-rows: auto auto;
		}
		.book .shelf {
			grid-template-rows: auto;
		}
		.pick-wrap {
			position: fixed !important;
			inset: auto 1rem 1rem 1rem !important;
			transform: none !important;
			min-width: 0 !important;
		}
		.pick {
			width: auto;
			padding: 0.4rem;
		}
		.pick :global(.pick-item) {
			min-height: 3.25rem;
		}
	}
</style>
