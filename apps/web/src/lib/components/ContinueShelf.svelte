<!--
	Continue reading on a public library (spec 011 amendment 1; design-mocks/continuing.html, option B).
	A shelf of covers: each book's cover, its place as one thin oxblood line, its title in two lines.
	One link per book. The line scrolls sideways when it holds more than fit; a visitor's places are
	kept on this device only, and the line under the covers says so.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { BookWithPositions } from '@longshelf/shared/library';
	import Cover from '#lib/components/Cover.svelte';
	import { splitPositions } from '#lib/library/format.ts';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';

	let { items }: { items: BookWithPositions[] } = $props();

	function book(item: BookWithPositions) {
		const p = splitPositions(item.positions).here?.percent ?? 0;
		const unavailable = connection().offline && !onDevice().has(item.book.id);
		const author = item.book.authors[0]?.name;
		const name = [
			`${item.book.title}${author ? `, ${author}` : ''}, ${p}%`,
			unavailable ? 'Needs a connection' : ''
		]
			.filter(Boolean)
			.join('; ');
		return { p, unavailable, name };
	}
</script>

{#if items.length}
	<section class="continue" aria-labelledby="continue-h">
		<h2 id="continue-h">Continue reading</h2>
		<ol class="shelf">
			{#each items as item (item.book.id)}
				{@const b = book(item)}
				<li>
					<span class="cover" aria-hidden="true"
						><Cover book={item.book} away={b.unavailable} /></span
					>
					<span class="bar" aria-hidden="true"><i style:width="{b.p}%"></i></span>
					<a
						class="title"
						class:muted={b.unavailable}
						href={resolve('/read/[id]', { id: item.book.id })}
						aria-label={b.name}>{item.book.title}</a
					>
				</li>
			{/each}
		</ol>
		<p class="where">Kept on this device.</p>
	</section>
{/if}

<style>
	.continue {
		margin: 0.5rem 0 2.25rem;
	}
	h2 {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.shelf {
		display: flex;
		gap: 1.25rem;
		margin: 1rem 0 0;
		padding: 0.25rem 0.25rem 0.5rem;
		margin-inline: -0.25rem;
		list-style: none;
		overflow-x: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--r-border) transparent;
	}
	li {
		position: relative;
		flex: 0 0 6rem;
	}
	@media (min-width: 48rem) {
		li {
			flex-basis: 7rem;
		}
	}
	.cover {
		display: block;
	}
	.bar {
		display: block;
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
	.title {
		display: -webkit-box;
		margin-top: 0.45rem;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
		text-decoration: none;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	/* One target per book: the title link covers the cover and its line. */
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
		border-radius: 0.125rem;
	}
	li:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.muted {
		color: var(--r-text-muted);
	}
	.where {
		margin-top: 0.5rem;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
</style>
