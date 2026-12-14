<!--
	Search results: one link per book, with its cover, title, author and why it matched.
	Spec 006: offline, each row says whether it opens now ("On this device") or not ("Needs a
	connection", with a faded cover); order never changes. A missing cover shows the title's
	first letter.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import Cover from '#lib/components/Cover.svelte';
	import { onDevice } from '#lib/offline/on-device.svelte.ts';
	import { connection } from '#lib/offline/connection.svelte.ts';
	import type { SearchHit } from '#lib/search/book-search.ts';

	let { items }: { items: SearchHit[] } = $props();
	const offline = $derived(connection().offline);
</script>

<ol class="results" aria-label="Search results">
	{#each items as { book, reason } (book.id)}
		{@const here = onDevice().has(book.id)}
		{@const away = offline && !here}
		<li class:away>
			<a class="row" href={resolve('/book/[id]', { id: book.id })}>
				<span class="cover" aria-hidden="true"><Cover {book} {away} /></span>
				<span class="text">
					<span class="main">
						<span class="title">{book.title}</span>
						<span class="author"
							>{book.authors.map((a) => a.name).join(', ') || 'Unknown author'}</span
						>
					</span>
					<span class="side">
						<span class="reason">{reason}</span>
						{#if offline}
							{#if here}
								<span class="state here"
									><Check class="size-3.5" aria-hidden="true" />On this device</span
								>
							{:else}
								<span class="state"
									><CloudOff class="size-3.5" aria-hidden="true" />Needs a connection</span
								>
							{/if}
						{/if}
					</span>
				</span>
			</a>
		</li>
	{/each}
</ol>

<style>
	.results {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		max-inline-size: none;
		border-bottom: 1px solid var(--r-border);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 1.125rem;
		padding: 0.75rem 0;
		text-decoration: none;
	}
	.cover {
		flex: none;
		display: block;
		width: 3.75rem;
	}
	.side {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.15rem;
	}
	.state {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.state.here {
		color: var(--r-ink);
	}
	.away .title,
	.away .reason {
		color: var(--r-text-muted);
	}
	@media (max-width: 40rem) {
		.side {
			align-items: flex-start;
		}
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 1.5rem;
	}
	.main {
		flex: 1 1 15rem;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.title {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
	}
	.row:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}
	.author,
	.reason {
		font-size: var(--r-text-sm);
	}
	.author {
		color: var(--r-text-muted);
	}
	.reason {
		color: var(--r-accent);
	}
</style>
