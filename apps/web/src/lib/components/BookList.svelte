<!--
	The Books tab's list view (spec 011 FR-005): a small cover, title, author and the read status in
	one row, so a long shelf takes about a third of the grid's height. One link per book.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { statusLabel, type Book, type ReadStatus } from '@longshelf/shared/library';
	import Cover from './Cover.svelte';

	let { books, statuses = {} }: { books: Book[]; statuses?: Record<string, ReadStatus> } = $props();
</script>

<ul class="list">
	{#each books as book (book.id)}
		{@const s = statuses[book.id]}
		{@const label = s ? statusLabel(s) : null}
		<li>
			<span class="cover" aria-hidden="true"><Cover {book} /></span>
			<a class="title" href={resolve('/book/[id]', { id: book.id })}>{book.title}</a>
			<span class="author">{book.authors[0]?.name ?? 'Unknown author'}</span>
			{#if label}<span class="st" class:done={s?.kind === 'finished'}>{label}</span>{/if}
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
	.st {
		grid-column: 3;
		grid-row: 1 / span 2;
		font-size: var(--r-text-xs);
		color: var(--r-accent);
		font-variant-numeric: tabular-nums;
	}
	.st.done {
		color: var(--r-text-muted);
	}
</style>
