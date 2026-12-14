<!--
	A book in a grid: cover (fixed 2:3, so nothing shifts while it loads), title clamped to two
	lines, author, read status (FR-005), and an optional reason line for suggestions. A ✓ on the
	cover when the book is downloaded on this device (spec 004).
	Spec 006: a missing cover gets the typeset binding (Cover). Offline, a book that isn't on this
	device keeps its place with a faded cover and "Needs a connection"; one that is says "On this
	device". The Downloaded tab shows each book's size instead of the ✓.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Book, ReadStatus } from '@longshelf/shared/library';
	import { statusLabel } from '@longshelf/shared/library';
	import Check from '@lucide/svelte/icons/check';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import Cover from '#lib/components/Cover.svelte';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';
	import { fileSize } from '#lib/library/format.ts';

	let {
		book,
		status,
		reason,
		size = 'md',
		fileBytes,
		hideHere = false,
		hideAuthor = false
	}: {
		book: Book;
		status?: ReadStatus;
		reason?: string;
		size?: 'sm' | 'md';
		/** The downloaded file's size, shown on the Downloaded tab. */
		fileBytes?: number;
		/** The Downloaded tab: everything is on this device, so no ✓. */
		hideHere?: boolean;
		/** Single-author pages omit the repeated author line unless the book has co-authors. */
		hideAuthor?: boolean;
	} = $props();

	const href = $derived(resolve('/book/[id]', { id: book.id }));
	const label = $derived(status ? statusLabel(status) : null);
	const author = $derived(book.authors[0]?.name ?? 'Unknown author');
	const showAuthor = $derived(!hideAuthor || book.authors.length > 1);
	const here = $derived(onDevice().has(book.id));
	const offline = $derived(connection().offline);
	const away = $derived(offline && !here);
	const small = $derived(size === 'sm' ? 'text-xs' : 'text-sm');
</script>

<div class="tile flex flex-col gap-0.5" class:tile-sm={size === 'sm'} class:away>
	<span class="cover mb-2 block" aria-hidden="true">
		<Cover {book} {away} />
		{#if here && !hideHere && !offline}<span class="here" title="On this device"
				><Check class="size-4" aria-hidden="true" /></span
			>{/if}
	</span>
	<a {href} class="title"
		>{book.title}{#if here && !hideHere}<span class="sr-only">
				(on this device)</span
			>{/if}{#if away}<span class="sr-only">. Needs a connection</span>{/if}</a
	>
	{#if showAuthor}<span class="{small} text-text-muted">{author}</span>{/if}
	{#if label}
		<span class="status" class:status-done={status?.kind === 'finished'}>{label}</span>
	{/if}
	{#if reason}
		<span class="mt-1 {small} {away ? 'text-text-muted' : 'text-accent'}">{reason}</span>
	{/if}
	{#if fileBytes}
		<span class="bytes">{fileSize(fileBytes)}</span>
	{/if}
	{#if offline && !hideHere}
		{#if away}
			<span class="line" aria-hidden="true"><CloudOff class="size-3.5" />Needs a connection</span>
		{:else}
			<span class="line here-line" aria-hidden="true"><Check class="size-3.5" />On this device</span
			>
		{/if}
	{/if}
</div>

<style>
	.tile {
		position: relative;
	}
	.cover {
		position: relative;
	}
	.here {
		position: absolute;
		top: 0.35rem;
		right: 0.35rem;
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		background: var(--r-bg);
		color: var(--r-ink);
		box-shadow: var(--r-shadow-tile);
	}
	.title {
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
		line-height: var(--r-leading-tight);
		min-height: 1.5rem;
		padding-block: 0.125rem;
		text-decoration: none;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	/* One target per tile: the title link covers the cover and metadata cleanly. */
	.title::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.title:focus-visible {
		outline: none;
	}
	.tile:has(.title:focus-visible) {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	.away .title {
		color: var(--r-text-muted);
	}
	.tile:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.tile-sm .title {
		font-size: var(--r-text-sm);
	}
	/* Quiet (spec 011 FR-011): your place in oxblood at normal weight; finished is muted. */
	.status {
		margin-top: 0.15rem;
		font-size: var(--r-text-xs);
		color: var(--r-accent);
		font-variant-numeric: tabular-nums;
	}
	.status-done {
		color: var(--r-text-muted);
	}
	.bytes {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.line {
		display: inline-flex;
		align-items: flex-start;
		gap: 0.35rem;
		margin-top: 0.15rem;
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.line :global(svg) {
		flex: none;
		margin-top: 0.15rem;
	}
	.here-line {
		color: var(--r-ink);
	}
</style>
