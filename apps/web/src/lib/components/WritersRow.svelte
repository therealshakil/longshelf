<!--
	Writers by face and name on a public library's front page (spec 008 amendment 2, FR-032, A2-8;
	design-mocks/showcase.html part 1). Up to ten writers with portraits, most books here first.
	Scrolls sideways on phones; ten across from 64rem. "All N writers" opens the Authors tab.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Author } from '@longshelf/shared/library';

	let {
		authors,
		limit = 10
	}: { authors: { author: Author; bookCount: number }[]; limit?: number } = $props();

	const shown = $derived(
		authors
			.filter((a) => a.author.portrait)
			.sort((x, y) => y.bookCount - x.bookCount || x.author.sort.localeCompare(y.author.sort))
			.slice(0, limit)
	);
	const dates = (a: Author) => a.lifeDates?.split(' · ')[0] ?? '';
</script>

{#if shown.length}
	<section class="row" aria-labelledby="writers-h">
		<div class="row-h">
			<h2 id="writers-h">Writers</h2>
			<a href="{resolve('/library')}?tab=authors">All {authors.length} writers</a>
		</div>
		<ul class="writers">
			{#each shown as { author } (author.id)}
				<li>
					<a href={resolve('/library/authors/[id]', { id: author.id })}>
						<img src={author.portrait!.url} alt="" loading="lazy" />
						<b>{author.name}</b>
						{#if dates(author)}<span>{dates(author)}</span>{/if}
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.row-h {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
		margin: 2.25rem 0 1rem;
	}
	.row-h h2 {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		line-height: 1.2;
		color: var(--r-ink);
	}
	.row-h a {
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-accent);
		white-space: nowrap;
	}
	.writers {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 7.5rem;
		gap: 1.25rem;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		list-style: none;
		margin: 0;
		padding: 0 0 0.75rem;
		scrollbar-width: thin;
		scrollbar-color: var(--r-control) transparent;
	}
	.writers li {
		max-inline-size: none;
		scroll-snap-align: start;
	}
	.writers a {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		text-decoration: none;
	}
	.writers img {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
		border-radius: var(--r-radius-cover);
		box-shadow: var(--r-shadow-tile);
		background: var(--r-surface);
		margin-bottom: 0.5rem;
	}
	.writers b {
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		line-height: 1.25;
		color: var(--r-ink);
	}
	.writers a:hover b {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 1px;
	}
	.writers span {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.row {
		container-type: inline-size;
	}
	/* Ten across only when every name fits its column; otherwise the row scrolls. */
	@container (min-width: 72rem) {
		.writers {
			grid-auto-flow: row;
			grid-template-columns: repeat(10, minmax(0, 1fr));
			overflow: visible;
		}
	}
	@media (max-width: 48rem) {
		.writers {
			grid-auto-columns: 6.25rem;
			gap: 1rem;
		}
	}
</style>
