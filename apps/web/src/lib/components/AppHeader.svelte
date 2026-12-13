<!--
	App header on every page except the reader: the logo and wordmark, which lead to the Library,
	the search field and the update icon (spec 011 FR-009, FR-010; design-mocks/library-home.html).
	The owner's library has one page, so no nav. A public library (`info` set, spec 008) shows its
	own name and Library · About.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { SyncState } from '@longshelf/shared/library';
	import type { LibraryInfo } from '#lib/library/info.ts';
	import SearchCombobox from './SearchCombobox.svelte';
	import SyncStatus from './SyncStatus.svelte';

	let {
		current,
		sync,
		query = '',
		info = null
	}: {
		current: 'library' | 'about' | null;
		sync: SyncState;
		query?: string;
		/** A public library's name and settings; null on the private one. */
		info?: LibraryInfo | null;
	} = $props();

	const name = $derived(info?.name ?? 'Longshelf');
</script>

<header class="flex flex-wrap items-center gap-x-4 gap-y-4 py-4 sm:gap-x-8">
	<a class="wordmark no-underline" href={resolve('/')} aria-label="{name}, library">
		<svg class="mark" viewBox="0 0 256 256" aria-hidden="true">
			<path class="mark-shelf" d="M16 16H64V192H240V240H16Z" />
			<path class="mark-book" d="M117.27 176.00L186.82 157.37L149.55 18.27L80.00 36.91Z" />
		</svg>
		<span class="wordmark-text">{name}</span>
	</a>
	{#if info}
		<nav aria-label="Main" class="flex gap-4 sm:gap-6">
			<a
				class="nav-link"
				href={resolve('/')}
				aria-current={current === 'library' ? 'page' : undefined}>Library</a
			>
			<a
				class="nav-link"
				href={resolve('/about')}
				aria-current={current === 'about' ? 'page' : undefined}>About</a
			>
		</nav>
	{/if}
	<SearchCombobox {query} />
	<SyncStatus {sync} publicOnly={Boolean(info)} />
</header>

<style>
	.wordmark {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
		letter-spacing: -0.01em;
	}
	.mark {
		width: 1.1em;
		height: 1.1em;
		flex: none;
	}
	.mark-shelf {
		fill: var(--r-ink);
	}
	.mark-book {
		fill: var(--r-accent);
	}
	.nav-link {
		color: var(--r-text-muted);
		font-weight: var(--r-weight-strong);
		text-decoration: none;
		padding-block: 0.4rem;
		border-bottom: 0.125rem solid transparent;
	}
	.nav-link:hover {
		color: var(--r-ink);
	}
	.nav-link[aria-current='page'] {
		color: var(--r-ink);
		border-color: var(--r-accent);
	}
	/* The narrowest phones show the logo alone; the link's aria-label keeps the name. */
	@media (max-width: 22rem) {
		.wordmark-text {
			display: none;
		}
	}
</style>
