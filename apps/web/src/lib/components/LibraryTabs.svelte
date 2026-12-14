<!--
	The Library's tabs (spec 011 FR-004). The page passes the tabs it has, in its order: a tab with
	nothing in it isn't passed. The chosen tab lives in the URL (?tab=), so Back and reload keep
	your place; the first tab needs no query. Keyboard follows the ARIA tabs pattern: arrows move,
	Home and End jump. Downloaded is last and icon only, set apart on the right after a hairline,
	and stays in view on a phone while the other tabs scroll.
-->
<script lang="ts" module>
	export const ALL_TABS = [
		{ id: 'books', label: 'Books' },
		{ id: 'authors', label: 'Writers' },
		{ id: 'collections', label: 'Collections' },
		{ id: 'genres', label: 'Genres' },
		{ id: 'news', label: 'News & magazines' },
		{ id: 'downloaded', label: 'Downloaded', icon: true }
	] as const;
	export type TabId = (typeof ALL_TABS)[number]['id'];
	export type Tab = (typeof ALL_TABS)[number];
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import CircleArrowDown from '@lucide/svelte/icons/circle-arrow-down';

	let {
		tabs,
		current,
		onSelect,
		panel
	}: {
		tabs: readonly Tab[];
		current: TabId;
		onSelect: (id: TabId) => void;
		panel: Snippet<[TabId]>;
	} = $props();

	let links: HTMLAnchorElement[] = $state([]);

	/** Once interactive, switch in place and keep focus; a new-tab click stays a normal link. */
	function click(e: MouseEvent, id: TabId, i: number) {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		onSelect(id);
		links[i]?.focus();
	}

	function key(e: KeyboardEvent, i: number) {
		const n = tabs.length;
		const to =
			e.key === 'ArrowRight'
				? (i + 1) % n
				: e.key === 'ArrowLeft'
					? (i - 1 + n) % n
					: e.key === 'Home'
						? 0
						: e.key === 'End'
							? n - 1
							: -1;
		if (to < 0) return;
		e.preventDefault();
		onSelect(tabs[to].id);
		links[to]?.focus();
	}
</script>

<div class="tabs" id="library-tabs" role="tablist" aria-label="Browse the library">
	{#each tabs as tab, i (tab.id)}
		<!-- A real link, so a tap works before the page is interactive. -->
		<a
			bind:this={links[i]}
			href="{resolve('/')}{i === 0 ? '' : `?tab=${tab.id}`}"
			role="tab"
			id="tab-{tab.id}"
			aria-selected={current === tab.id}
			aria-controls="panel-{tab.id}"
			tabindex={current === tab.id ? 0 : -1}
			class:icon-tab={'icon' in tab}
			aria-label={'icon' in tab ? tab.label : undefined}
			title={'icon' in tab ? tab.label : undefined}
			onclick={(e) => click(e, tab.id, i)}
			onkeydown={(e) => key(e, i)}
			>{#if 'icon' in tab}<CircleArrowDown
					class="size-5"
					aria-hidden="true"
				/>{:else}{tab.label}{/if}</a
		>
	{/each}
</div>
<div role="tabpanel" id="panel-{current}" aria-labelledby="tab-{current}" tabindex="-1">
	{@render panel(current)}
</div>

<style>
	.tabs {
		display: flex;
		gap: 1.75rem;
		border-bottom: 1px solid var(--r-border);
		margin-bottom: 1.25rem;
		overflow-x: auto;
		scroll-margin-top: 0.5rem;
		scrollbar-width: none;
	}
	a {
		display: inline-block;
		text-decoration: none;
		padding: 0.7rem 0;
		border: 0;
		border-bottom: 0.125rem solid transparent;
		margin-bottom: -1px;
		background: transparent;
		font: inherit;
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
		white-space: nowrap;
	}
	a:hover {
		color: var(--r-ink);
	}
	a[aria-selected='true'] {
		color: var(--r-ink);
		border-color: var(--r-accent);
	}
	/* Downloaded: last, apart on the right; sticky so it stays in view while the row scrolls. */
	.icon-tab {
		position: sticky;
		right: 0;
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 4rem;
		padding-left: 1.25rem;
		border-bottom-color: transparent;
		/* The page's own paper, grain included, so the pinned tab doesn't show as a lighter box. */
		background: var(--r-bg) var(--r-grain);
	}
	.icon-tab::before {
		content: '';
		position: absolute;
		left: -1.5rem;
		top: 0;
		bottom: 0;
		width: 1.5rem;
		background: var(--r-bg) var(--r-grain);
		mask-image: linear-gradient(to left, var(--r-ink), transparent);
		pointer-events: none;
	}
	/* A hairline separates the pinned Downloaded icon from scrolling tabs. */
	.icon-tab {
		border-left: 1px solid var(--r-border);
	}
	/* The selected line sits under the icon, not the gap before the hairline. */
	.icon-tab[aria-selected='true'] {
		border-bottom-color: transparent;
	}
	.icon-tab[aria-selected='true']::after {
		content: '';
		position: absolute;
		left: 1.25rem;
		right: 0;
		bottom: 0;
		height: 0.125rem;
		background: var(--r-accent);
	}
	[role='tabpanel']:focus {
		outline: none;
	}
</style>
