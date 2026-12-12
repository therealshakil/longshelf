<!--
	Contents, in a sheet from the left. Grouped as the book groups them; the current chapter is
	marked by weight and a tint, not colour alone. Each shows the page or location it starts at
	(spec 013 FR-013); the numbers follow once they're worked out.
-->
<script lang="ts">
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import type { TocItem } from '#lib/reader/foliate.d.ts';
	import type { PlaceKind } from '#lib/reader/place-numbers.ts';

	let {
		open = $bindable(false),
		title,
		toc,
		currentHref,
		counted,
		numbers,
		onPick
	}: {
		open?: boolean;
		title: string;
		toc: TocItem[];
		currentHref?: string;
		/** What this book counts in, and how many. */
		counted?: { kind: PlaceKind; total: string };
		/** Each entry's number, by its link. */
		numbers?: Map<string, string>;
		onPick: (href: string) => void;
	} = $props();
</script>

{#snippet items(list: TocItem[], depth: number)}
	{#each list as item (item.href + item.label)}
		<li>
			<button
				type="button"
				class="toc-item"
				style:padding-inline-start="{0.6 + depth * 1}rem"
				aria-current={item.href && item.href === currentHref ? 'location' : undefined}
				onclick={() => {
					onPick(item.href);
					open = false;
				}}
			>
				<span>{item.label}</span>
				{#if numbers?.has(item.href)}<span class="number">{numbers.get(item.href)}</span>{/if}
			</button>
			{#if item.subitems?.length}
				<ol class="m-0 list-none p-0">{@render items(item.subitems, depth + 1)}</ol>
			{/if}
		</li>
	{/each}
{/snippet}

<Sheet.Root bind:open>
	<Sheet.Content side="left" class="w-full gap-0 bg-bg p-0 sm:max-w-[26rem]">
		<Sheet.Header class="px-6 pt-6 pb-2">
			<Sheet.Title class="title-reading text-2xl text-ink">Contents</Sheet.Title>
			<Sheet.Description class="font-reading text-text-muted"
				>{title}{#if counted}<span class="count">
						· {counted.total} {counted.kind}s</span
					>{/if}</Sheet.Description
			>
		</Sheet.Header>
		<nav class="overflow-y-auto px-6 pb-6" aria-label="Chapters">
			<ol class="m-0 list-none p-0">{@render items(toc, 0)}</ol>
			{#if counted}
				<p class="note">
					{counted.kind === 'page'
						? 'These are the page numbers of the print edition.'
						: 'Locations are counted from the text, so they’re the same on every device and at any text size.'}
				</p>
			{/if}
		</nav>
	</Sheet.Content>
</Sheet.Root>

<style>
	.toc-item {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
		width: 100%;
		min-height: 2.75rem;
		padding-block: 0.55rem;
		padding-inline-end: 0.6rem;
		border: 0;
		border-radius: var(--r-radius-sm);
		background: transparent;
		font: inherit;
		font-family: var(--r-font-reading);
		color: var(--r-ink);
		text-align: start;
		cursor: pointer;
	}
	.toc-item:hover {
		background: color-mix(in oklab, var(--r-bg), var(--r-ink) 5%);
	}
	.toc-item[aria-current] {
		background: var(--r-surface);
		font-weight: var(--r-weight-title);
	}
	.number {
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-variant-numeric: tabular-nums;
		color: var(--r-text-muted);
	}
	.toc-item[aria-current] .number {
		color: inherit;
	}
	.count {
		font-variant-numeric: tabular-nums;
	}
	.note {
		margin-top: 1rem;
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
</style>
