<!--
	In its time (spec 008 amendment 5), option B of design-mocks/in-its-time.html: the first passage
	open, the rest behind one line that counts them. Each passage is a figure, the credit outside the
	quotation: the writer, the work, then the kind and how they stood to the book. Quoted, never written.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { VOICE_KINDS, type Voice } from '@longshelf/shared/library';
	import { curlyQuotes, voiceRelation } from '#lib/library/format.ts';

	let {
		voices,
		firstYear,
		writers = {}
	}: {
		voices: Voice[];
		/** The book's first-published year, for the gaps (never its edition year). */
		firstYear?: string;
		/** Writer name to author id, for the writers this library has a page for. */
		writers?: Record<string, string>;
	} = $props();

	const first = $derived(voices[0]);
	const rest = $derived(voices.slice(1));
	/** Keeps an initial with the name after it ("W. E. B. Du Bois"); the wording stays as quoted. */
	const keep = (s: string) => s.replace(/\b([A-Z]\.) (?=[A-Z])/g, '$1\u00a0');
	/** A paragraph that opens on a quotation mark hangs it in the margin, so the text edge stays straight. */
	const hangs = (s: string) => /^[“‘"']/.test(s);
</script>

{#snippet figure(v: Voice)}
	<figure class="voice">
		<blockquote cite={v.url} lang={v.lang}>
			{#each v.text as p, i (i)}<p class:hang={hangs(p)}>{curlyQuotes(keep(p))}</p>{/each}
		</blockquote>
		<figcaption>
			{#if writers[v.who]}
				<a class="who" href={resolve('/library/authors/[id]', { id: writers[v.who] })}
					>{keep(v.who)}</a
				>
			{:else}
				<span class="who">{keep(v.who)}</span>
			{/if}
			{#if v.kind !== 'preface'}
				<span class="work"
					>in <cite
						><!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- its public-domain source, off the site -->
						<a href={v.url} rel="external">{curlyQuotes(v.work)}</a></cite
					></span
				>
			{/if}
			{#if v.note}<span class="note">{curlyQuotes(v.note)}</span>{/if}
			<span class="rel"
				><span class="kind">{VOICE_KINDS[v.kind]}</span>{voiceRelation(v, firstYear).slice(
					VOICE_KINDS[v.kind].length
				)}</span
			>
		</figcaption>
	</figure>
{/snippet}

<div class="voices">
	{@render figure(first)}
	{#if rest.length}
		<details class="rest">
			<summary>
				<ChevronRight class="chev size-4" aria-hidden="true" />
				{rest.length === 1 ? 'One more passage' : `${rest.length} more passages`}
				<span class="years">{rest.map((v) => v.year).join(', ')}</span>
			</summary>
			<div class="voices">
				{#each rest as v, i (i)}{@render figure(v)}{/each}
			</div>
		</details>
	{/if}
</div>

<style>
	.voices {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}
	blockquote {
		margin: 0;
		padding-left: 1.25rem;
		border-left: 1px solid var(--r-control);
	}
	blockquote p {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		line-height: 1.65;
		color: var(--r-ink);
		text-wrap: pretty;
	}
	blockquote p.hang {
		text-indent: -0.42em;
	}
	blockquote p + p {
		margin-top: 0.8rem;
	}
	figure {
		margin: 0;
	}
	figcaption {
		margin-top: 0.6rem;
		padding-left: 1.25rem;
		font-size: var(--r-text-sm);
		line-height: 1.45;
		text-wrap: pretty;
	}
	.who {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
	}
	a.who {
		text-underline-offset: 0.2em;
	}
	.work,
	.rel,
	.note {
		color: var(--r-text-muted);
	}
	.work a {
		color: inherit;
		text-underline-offset: 0.2em;
	}
	cite {
		font-style: normal;
	}
	.note,
	.rel {
		display: block;
	}
	.kind {
		color: var(--r-text);
		font-weight: var(--r-weight-title);
	}
	.rest > summary {
		list-style: none;
		cursor: pointer;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: fit-content;
		min-height: 2.75rem;
		padding-inline: 0.25rem 0.5rem;
		margin-inline-start: -0.25rem;
		font-weight: var(--r-weight-strong);
		color: var(--r-ink);
		font-size: var(--r-text-sm);
	}
	.rest > summary::-webkit-details-marker {
		display: none;
	}
	.rest > summary .years {
		color: var(--r-text-muted);
		font-weight: var(--r-weight-regular);
	}
	.rest > summary :global(.chev) {
		color: var(--r-text-muted);
	}
	.rest[open] > summary :global(.chev) {
		transform: rotate(90deg);
	}
	.rest[open] > summary {
		margin-bottom: 1.5rem;
	}
</style>
