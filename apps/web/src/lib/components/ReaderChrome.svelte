<!--
	The reader's two thin bars. Top: back, title and chapter, a slot for the device notice,
	Contents, text settings (and bookmark when wired, spec 015). Bottom: one line (spec 013), your page or location and
	the turns left in the chapter, under a thin bar that shows how far through the book you are and can
	be dragged (spec 014).
	A tap in the middle of the page hides both (handled by the route); they slide only when the
	system allows motion.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ListIcon from '@lucide/svelte/icons/list';
	import ALargeSmall from '@lucide/svelte/icons/a-large-small';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import type { Place, Spot } from '#lib/reader/place-numbers.ts';
	import type { Scrub } from '#lib/reader/Reader.svelte';
	import GoToPlace from './GoToPlace.svelte';
	import ProgressBar from './ProgressBar.svelte';

	let {
		title,
		chapter,
		at,
		place,
		turnsLeft,
		back,
		bookTotal = '',
		hidden = false,
		topHeight = $bindable(0),
		bookmarked = false,
		backHref,
		notice,
		onContents,
		onText,
		onBookmark,
		goToOpen = $bindable(false),
		onGo,
		scrub,
		moving = $bindable(null),
		onScrub,
		onBack,
		headingLevel = 1
	}: {
		title: string;
		chapter?: string;
		/** Where you are along the progress bar, 0 to 1. */
		at: number;
		/** Absent until the book has opened. */
		place?: Place;
		turnsLeft?: number;
		/** Where the last jump left from: "Back to page 212". */
		back?: Place;
		/** "1,340": the highest page, or the number of locations. */
		bookTotal?: string;
		hidden?: boolean;
		/** Height of the top bar, so the page starts below it (it grows when a notice shows). */
		topHeight?: number;
		bookmarked?: boolean;
		backHref: string;
		notice?: Snippet;
		onContents: () => void;
		onText: () => void;
		/** Shown only when provided; bookmarks are parked in spec 015. */
		onBookmark?: () => void;
		goToOpen?: boolean;
		/** Go to what was typed; false if it's no place in this book. */
		onGo: (typed: string) => Promise<boolean>;
		/** What the bar needs to be dragged; absent until the book has opened. */
		scrub?: Scrub;
		/** A move along the bar is being chosen; null cancels it. */
		moving?: 'drag' | 'keys' | null;
		onScrub: (spot: Spot) => Promise<unknown>;
		onBack: () => void;
		/** 1 in the reader; 2 inside the design catalogue where the page already has an h1. */
		headingLevel?: 1 | 2;
	} = $props();

	// "Book IV · Chapter 40": where room is short, the book shortens before the chapter does.
	const split = $derived(chapter?.lastIndexOf(' · ') ?? -1);
	const part = $derived(split > 0 ? chapter!.slice(0, split) : '');
	const chapterName = $derived(split > 0 ? chapter!.slice(split + 3) : chapter);

	let placeLine = $state<HTMLButtonElement>();
	let bar = $state<ReturnType<typeof ProgressBar>>();
	let aimed = $state<Place>();
	const left = $derived(
		turnsLeft === undefined
			? ''
			: turnsLeft === 0
				? 'End of chapter'
				: `${turnsLeft} ${turnsLeft === 1 ? 'turn' : 'turns'} left in chapter`
	);
</script>

<header class="top reveal" class:off={hidden} inert={hidden} bind:clientHeight={topHeight}>
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- backHref is resolved by the route -->
	<a class="btn" href={backHref} aria-label="Back to the book"
		><ChevronLeft class="size-5" aria-hidden="true" /></a
	>
	<div class="title">
		<svelte:element this={`h${headingLevel}`} class="book-title">{title}</svelte:element>
		{#if chapter}<span class="where"
				>{#if part}<span class="part">{part}</span><span class="sep">&nbsp;·&nbsp;</span>{/if}<span
					class="chapter">{chapterName}</span
				></span
			>{/if}
	</div>
	{#if notice}<div class="notice">{@render notice()}</div>{/if}
	<nav class="tools" aria-label="Reader">
		<button type="button" class="btn" aria-label="Contents" onclick={onContents}
			><ListIcon class="size-5" aria-hidden="true" /></button
		>
		<button type="button" class="btn" aria-label="Text settings" onclick={onText}
			><ALargeSmall class="size-5" aria-hidden="true" /></button
		>
		{#if onBookmark}
			<button
				type="button"
				class="btn"
				aria-label="Bookmark this page"
				aria-pressed={bookmarked}
				onclick={onBookmark}
				><Bookmark
					class="size-5"
					fill={bookmarked ? 'currentColor' : 'none'}
					aria-hidden="true"
				/></button
			>
		{/if}
	</nav>
</header>

<footer
	class="bottom reveal"
	class:off={hidden}
	inert={hidden}
	onfocusout={(e) => {
		// Leaving the bar with the keyboard cancels; its Open button is still here.
		if (moving === 'keys' && !e.currentTarget.contains(e.relatedTarget as Node | null))
			moving = null;
	}}
>
	<ProgressBar
		{at}
		{place}
		{chapter}
		{scrub}
		bind:moving
		bind:aimed
		bind:this={bar}
		onGo={onScrub}
	/>
	<div class="line">
		{#if place}
			<button
				type="button"
				class="place"
				bind:this={placeLine}
				aria-haspopup="dialog"
				aria-expanded={goToOpen}
				onclick={() => {
					moving = null;
					goToOpen = !goToOpen;
				}}
				>{place.before} <b>{place.number}</b>{#if place.total}<span
						class="of"
						class:tight={back || moving}>&nbsp;of {place.total}</span
					>{/if}<ChevronsUpDown class="cue size-3.5" aria-hidden="true" /><span class="sr-only"
					>, go to {place.kind}</span
				></button
			>
			{#if moving === 'drag'}<span class="left">Drag up to cancel</span>
			{:else if moving === 'keys' && aimed}
				<button type="button" class="back" onclick={() => bar?.open()}
					>Open {aimed.before.toLowerCase()} {aimed.number}</button
				>
			{:else if back}
				<button type="button" class="back" onclick={onBack}
					>Back to {back.before.toLowerCase()} {back.number}</button
				>
			{:else if left}<span class="left">{left}</span>{/if}
		{/if}
	</div>
	{#if place}
		<GoToPlace bind:open={goToOpen} kind={place.kind} total={bookTotal} opener={placeLine} {onGo} />
	{/if}
</footer>

<style>
	.top,
	.bottom {
		position: fixed;
		inset-inline: 0;
		z-index: 30;
		background: color-mix(in oklab, var(--r-bg) 94%, transparent);
		padding-inline: clamp(0.75rem, 3vw, 2rem);
	}
	.top {
		top: 0;
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		align-items: center;
		gap: 1rem;
		padding-block: 0.6rem;
		border-bottom: 1px solid var(--r-border);
	}
	.bottom {
		bottom: 0;
		padding-block: 0.25rem max(0.375rem, env(safe-area-inset-bottom));
	}
	.off.top {
		transform: translateY(-100%);
		opacity: 0;
	}
	.off.bottom {
		transform: translateY(100%);
		opacity: 0;
	}
	.title {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		line-height: var(--r-leading-tight);
	}
	.title .book-title {
		margin: 0;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-base);
		font-weight: var(--r-weight-title);
		line-height: var(--r-leading-tight);
		color: var(--r-ink);
	}
	.title span {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.tools {
		display: flex;
		gap: 0.25rem;
	}
	.btn {
		display: grid;
		place-items: center;
		width: var(--r-target);
		height: var(--r-target);
		border: 0;
		border-radius: var(--r-radius-pill);
		background: transparent;
		color: var(--r-ink);
		cursor: pointer;
	}
	.btn:hover {
		background: color-mix(in oklab, var(--r-bg), var(--r-ink) 6%);
	}
	.title .book-title,
	.part,
	.chapter {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title .book-title,
	.title .where {
		max-width: 100%;
	}
	.title .where {
		display: flex;
		justify-content: center;
		white-space: nowrap;
	}
	.part {
		min-width: 0;
	}
	.chapter {
		flex: none;
		max-width: 100%;
	}
	.line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		min-height: var(--r-target);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.place,
	.back {
		min-height: var(--r-target);
		padding: 0 0.5rem;
		border: 0;
		border-radius: var(--r-radius-sm);
		background: transparent;
		color: inherit;
		font: inherit;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
	}
	.place {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		margin-inline-start: -0.5rem;
		font-size: var(--r-text-sm);
	}
	.place :global(.cue) {
		color: var(--r-text-muted);
		flex: none;
	}
	.place b {
		font-weight: var(--r-weight-title);
		color: var(--r-text);
	}
	.place:hover,
	.place[aria-expanded='true'],
	.back:hover {
		background: var(--r-surface);
	}
	.back {
		margin-inline-end: -0.5rem;
		font-size: var(--r-text-xs);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	/* The turns left give way before your place does. */
	.left {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: var(--r-text-xs);
	}
	@media (max-width: 22rem) {
		.part,
		.sep {
			display: none;
		}
	}
	@media (max-width: 24rem) {
		.of.tight {
			display: none;
		}
	}
	@media (max-width: 40rem) {
		.top {
			grid-template-columns: auto 1fr auto;
			gap: 0.4rem 0.25rem;
		}
		.notice {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
</style>
