<!--
	The Books tab's list view (spec 011 FR-005): a small cover, title, author and the read status in
	one row, so a long shelf takes about a third of the grid's height. One link per book.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import { statusLabel, type Book, type ReadStatus } from '@longshelf/shared/library';
	import Cover from './Cover.svelte';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';

	let { books, statuses = {} }: { books: Book[]; statuses?: Record<string, ReadStatus> } = $props();

	const offline = $derived(connection().offline);
	const stored = $derived(onDevice());
</script>

<ul class="list">
	{#each books as book (book.id)}
		{@const s = statuses[book.id]}
		{@const label = s ? statusLabel(s) : null}
		{@const here = stored.has(book.id)}
		{@const away = offline && !here}
		<li class:away>
			<span class="cover" aria-hidden="true"><Cover {book} {away} /></span>
			<a class="title" href={resolve('/book/[id]', { id: book.id })}
				>{book.title}{#if here}<span class="sr-only"> (on this device)</span>{/if}{#if away}<span
						class="sr-only">. Needs a connection</span
					>{/if}</a
			>
			<span class="author">{book.authors[0]?.name ?? 'Unknown author'}</span>
			<span class="meta">
				{#if label}<span class="st" class:done={s?.kind === 'finished' || away}>{label}</span>{/if}
				{#if offline}
					{#if away}
						<span class="off" aria-hidden="true"
							><CloudOff class="size-3.5" />Needs a connection</span
						>
					{:else}
						<span class="off here" aria-hidden="true"><Check class="size-3.5" />On this device</span
						>
					{/if}
				{:else if here}
					<span class="here-mark" title="On this device" aria-hidden="true"
						><Check class="size-3.5" /></span
					>
				{/if}
			</span>
		</li>
	{/each}
</ul>

<style>
	.list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
		column-gap: 2.5rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		max-inline-size: none;
		position: relative;
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr) auto;
		column-gap: 0.9rem;
		align-items: center;
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	.cover {
		grid-row: 1 / span 2;
		display: block;
	}
	.title {
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
		text-decoration: none;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.title:focus-visible {
		outline: none;
	}
	li:has(.title:focus-visible) {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	li:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.author {
		grid-column: 2;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.away .title {
		color: var(--r-text-muted);
	}
	.meta {
		grid-column: 3;
		grid-row: 1 / span 2;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.15rem;
	}
	.st {
		font-size: var(--r-text-xs);
		color: var(--r-accent);
		font-variant-numeric: tabular-nums;
	}
	.st.done {
		color: var(--r-text-muted);
	}
	.off {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.off.here {
		color: var(--r-ink);
	}
	.here-mark {
		display: inline-flex;
		color: var(--r-text-muted);
	}
</style>
