<!--
	A collection or genre as three fanned covers, its name and how many books it holds. A missing
	cover shows the typeset binding (spec 006).
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Cover from '#lib/components/Cover.svelte';
	import type { ShelfSummary } from '@longshelf/shared/library';

	let { shelf }: { shelf: ShelfSummary } = $props();
</script>

<a class="stack" href={resolve('/library/shelf/[kind]/[id]', { kind: shelf.kind, id: shelf.id })}>
	<span class="spread" aria-hidden="true">
		{#each shelf.sample as b (b.id)}
			<span class="fan"><Cover book={b} /></span>
		{/each}
	</span>
	<b>{shelf.name}</b>
	<span class="n">{shelf.count} {shelf.count === 1 ? 'book' : 'books'}</span>
</a>

<style>
	.stack {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		text-decoration: none;
	}
	.spread {
		display: flex;
		align-items: flex-end;
		height: 10.5rem;
		margin-bottom: 0.7rem;
	}
	.fan {
		display: block;
		width: 7rem;
	}
	.fan + .fan {
		margin-left: -3.5rem;
	}
	/* Two to a row on a phone, as the mock: the fan scales with its column. */
	@media (max-width: 40rem) {
		.spread {
			height: auto;
			aspect-ratio: 4 / 3;
		}
		.fan {
			width: 50%;
		}
		.fan + .fan {
			margin-left: -25%;
		}
	}
	b {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.stack:hover b {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.n {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
	}
</style>
