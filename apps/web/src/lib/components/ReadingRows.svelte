<!--
	The books in progress at the top of the Library (spec 011 FR-002; design-mocks/library-home.html).
	Bar only: a small cover, title, author and one bar. A grey tick marks the other device's place
	when it differs by 2 points or more. Three show; "N more" shows the rest. Each row is one link
	to the reader. Two columns from 48rem.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { BookWithPositions } from '@longshelf/shared/library';
	import Cover from '#lib/components/Cover.svelte';
	import { deviceName, splitPositions } from '#lib/library/format.ts';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';

	let { items, heading, note }: { items: BookWithPositions[]; heading: string; note?: string } =
		$props();

	const SHOW = 3;
	let open = $state(false);
	const shown = $derived(open ? items : items.slice(0, SHOW));

	function row(item: BookWithPositions) {
		const { here, other } = splitPositions(item.positions);
		const p = here?.percent ?? 0;
		const tick = other && Math.abs(other.percent - p) >= 2 ? other : null;
		const offline = connection().offline;
		const unavailable = offline && !onDevice().has(item.book.id);
		const name = [
			`${item.book.title}, ${Math.round(p)}%`,
			tick
				? `${deviceName(tick)} ${offline ? 'last seen at' : 'at'} ${Math.round(tick.percent)}%`
				: '',
			unavailable ? 'Needs a connection' : ''
		]
			.filter(Boolean)
			.join('; ');
		return { p, tick, unavailable, name };
	}
</script>

{#if items.length}
	<section class="reading" aria-labelledby="reading-h">
		<div class="sec-h">
			<h2 id="reading-h">{heading}</h2>
			<span>{note ?? `${items.length} ${items.length === 1 ? 'book' : 'books'}`}</span>
		</div>
		<ol class="rows">
			{#each shown as item (item.book.id)}
				{@const r = row(item)}
				<li class="row">
					<span class="cover" aria-hidden="true"
						><Cover book={item.book} away={r.unavailable} /></span
					>
					<a
						class="title"
						class:muted={r.unavailable}
						href={resolve('/read/[id]', { id: item.book.id })}
						aria-label={r.name}>{item.book.title}</a
					>
					<span class="author">{item.book.authors[0]?.name ?? 'Unknown author'}</span>
					<span class="bar" aria-hidden="true"
						><i style:width="{r.p}%"></i>{#if r.tick}<u style:left="{r.tick.percent}%"
							></u>{/if}</span
					>
				</li>
			{/each}
		</ol>
		{#if items.length > SHOW}
			<button class="more" type="button" aria-expanded={open} onclick={() => (open = !open)}>
				{open ? 'Fewer' : `${items.length - SHOW} more`}
			</button>
		{/if}
	</section>
{/if}

<style>
	.reading {
		margin: 0.5rem 0 2.25rem;
	}
	.sec-h {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
		margin-bottom: 0.5rem;
	}
	h2 {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.sec-h span {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.rows {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: 3rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	@media (min-width: 48rem) {
		.rows {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.row {
		max-inline-size: none;
		position: relative;
		display: grid;
		grid-template-columns: 2.75rem minmax(0, 1fr);
		column-gap: 1rem;
		align-items: center;
		padding: 0.75rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	.cover {
		grid-row: 1 / span 3;
		display: block;
	}
	.title {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
		text-decoration: none;
	}
	/* One target per book: the title link covers the row. */
	.title::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.title:focus-visible {
		outline: none;
	}
	.row:has(.title:focus-visible) {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	.row:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.muted {
		color: var(--r-text-muted);
	}
	.author {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
	.bar {
		position: relative;
		height: 0.125rem;
		margin-top: 0.6rem;
		background: var(--r-border);
	}
	.bar i {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--r-accent);
	}
	.bar u {
		position: absolute;
		top: -0.25rem;
		width: 1px;
		height: 0.625rem;
		background: var(--r-control);
	}
	.more {
		margin-top: 0.5rem;
		min-height: 2.75rem;
		padding: 0;
		background: none;
		border: 0;
		font: inherit;
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-text);
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 1px;
	}
</style>
