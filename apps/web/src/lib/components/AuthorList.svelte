<!--
	The Writers tab (spec 011 US5): every writer with their portrait, or a quiet initials plate where
	there is none, grouped by surname letter, with the shelf's rail. Three columns on wide screens,
	one on phones.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Author } from '@longshelf/shared/library';
	import { letterGroups } from '#lib/library/shelf.ts';
	import ShelfRail from './ShelfRail.svelte';
	import BackToTop from './BackToTop.svelte';

	let { authors }: { authors: { author: Author; bookCount: number }[] } = $props();

	const groups = $derived(letterGroups(authors, (a) => a.author.sort.toLocaleLowerCase()));

	/** "JA" for "Austen, Jane"; one letter for a single name. */
	function initials(a: Author) {
		const [last, first] = a.sort.split(',').map((x) => x.trim());
		return first ? `${first[0]}${last[0]}` : (last[0] ?? '');
	}
</script>

<p class="count">{authors.length} writers</p>
{#each groups as g (g.key)}
	<h2 class="letter" id="writers-{g.key}">{g.label}<small>{g.items.length}</small></h2>
	<ul class="writers">
		{#each g.items as { author, bookCount } (author.id)}
			<li>
				<a href={resolve('/library/authors/[id]', { id: author.id })}>
					{#if author.portrait}
						<img src={author.portrait.url} alt="" loading="lazy" />
					{:else}
						<span class="ini" aria-hidden="true">{initials(author)}</span>
					{/if}
					<span class="who">
						<b>{author.name}</b>
						<span>{bookCount} {bookCount === 1 ? 'book' : 'books'}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/each}
<ShelfRail {groups} idPrefix="writers-" clearOf="#library-tabs" />
<BackToTop target="#library-tabs" label="Back to the top of the writers" />

<style>
	.count {
		margin-bottom: 0.5rem;
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
	.letter {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		margin: 1.5rem 0 0.5rem;
		padding-bottom: 0.25rem;
		border-bottom: 1px solid var(--r-border);
		scroll-margin-top: 1rem;
	}
	.letter small {
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
	}
	.writers {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		column-gap: 2.5rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	/* room for the rail, where there's room to spare */
	@media (min-width: 40rem) {
		.writers {
			padding-right: 3rem;
		}
	}
	li {
		max-inline-size: none;
		border-bottom: 1px solid var(--r-border);
	}
	a {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr);
		gap: 1rem;
		align-items: center;
		min-height: 4.5rem;
		padding: 0.6rem 0;
		text-decoration: none;
	}
	img,
	.ini {
		width: 3rem;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
		border-radius: var(--r-radius-sm);
		background: var(--r-surface);
	}
	.ini {
		display: grid;
		place-items: center;
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		color: var(--r-text-muted);
	}
	.who {
		display: grid;
	}
	b {
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
	}
	a:hover b {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.who span {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 40rem) {
		.writers {
			grid-template-columns: 1fr;
		}
	}
</style>
