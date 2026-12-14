<!--
	A writer's page, the same in both libraries (spec 008 amendment 4, FR-039 to FR-041;
	design-mocks/showcase.html parts 2 and 2b). Portrait, dates and the Wikipedia introduction with
	its article and licence, the books here, then WriterMore (notable works, life and places,
	related writers, read more). Each part shows when its data exists; the public library shows
	more only because its lookups find more. Notable works stay, as DR-0005 set them.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import BookTile from '#lib/components/BookTile.svelte';
	import { portraitCredit } from '#lib/library/format.ts';
	import WriterMore from '#lib/components/WriterMore.svelte';
	import { libraryInfo } from '#lib/library/info.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const a = $derived(data.page.author);
	const owned = $derived(new Map(data.page.books.map((b) => [b.book.id, b])));
	const paragraphs = $derived(a.bio?.text.split(/\n{2,}/) ?? []);
	// "1891–1960 · American novelist": the dates lead, in weight.
	const life = $derived.by(() => {
		const [dates, ...rest] = (a.lifeDates ?? '').split(' · ');
		return { dates, rest: rest.join(' · ') };
	});
	const wikidata = $derived(a.links?.find((l) => l.label === 'Wikidata')?.href);
	const count = $derived(data.page.books.length);
	const finished = $derived(data.page.finishedCount ?? 0);
</script>

<svelte:head>
	<title>{a.name} · {libraryInfo().name}</title>
</svelte:head>

<main class="page">
	<nav class="crumbs" aria-label="Breadcrumb">
		<a href={resolve('/')}>Library</a><span aria-hidden="true">/</span><a
			href="{resolve('/')}?tab=authors">Writers</a
		>
	</nav>
	<div class="top" class:no-portrait={!a.portrait}>
		{#if a.portrait}
			<figure>
				<img src={a.portrait.url} alt={a.portrait.alt} />
				<figcaption>
					{portraitCredit(a.portrait.credit)} ·
					{#if a.portrait.source}<a href={a.portrait.source} rel="external">{a.portrait.licence}</a
						>{:else}{a.portrait.licence}{/if}
				</figcaption>
			</figure>
		{/if}
		<div class="intro">
			<h1>{a.name}</h1>
			<p class="life">
				{#if life.dates}<b>{life.dates}</b>{` · ${life.rest ? `${life.rest} · ` : ''}`}{/if}<span
					class="num">{count}</span
				>
				{count === 1 ? 'book' : 'books'} here{#if finished}&nbsp;· <span class="num"
						>{finished}</span
					> finished{/if}
			</p>
			{#if a.bio}
				<div class="bio">
					{#each paragraphs as p, i (i)}<p>{p}</p>{/each}
				</div>
				{#if a.bio.article}
					<p class="src">
						From the Wikipedia article <a href={a.bio.source} rel="external">{a.bio.article}</a> ·
						<a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="external"
							>{a.bio.licence ?? 'CC BY-SA 4.0'}</a
						>{#if wikidata}&nbsp;· Facts from <a href={wikidata} rel="external">Wikidata</a>{/if}
					</p>
				{:else}
					<p class="src">
						Biography from <a href={a.bio.source} rel="external">Wikipedia</a>, CC BY-SA 4.0{#if wikidata}&nbsp;·
							Facts from <a href={wikidata} rel="external">Wikidata</a>{/if}
					</p>
				{/if}
			{/if}
		</div>
	</div>

	<h2 class="section-h">Books here<span class="n">{count}</span></h2>
	<ul class="grid">
		{#each data.page.books as b (b.book.id)}
			<li><BookTile book={b.book} status={b.status} /></li>
		{/each}
	</ul>

	<WriterMore author={a} {owned} portraits={data.portraits} addresses={data.addresses} />
</main>

<style>
	.page {
		padding: 1rem 0 4rem;
	}
	.crumbs {
		display: flex;
		gap: 0.5rem;
		font-size: var(--r-text-sm);
		margin-bottom: 0.75rem;
	}
	.crumbs a {
		color: var(--r-text-muted);
		text-decoration: none;
	}
	.crumbs a:hover {
		color: var(--r-ink);
		text-decoration: underline;
	}
	.crumbs span {
		color: var(--r-text-muted);
	}
	.top {
		display: grid;
		grid-template-columns: minmax(0, 14rem) minmax(0, 42rem);
		gap: 2rem 3rem;
		align-items: start;
		margin-bottom: 2.5rem;
	}
	.top.no-portrait {
		grid-template-columns: minmax(0, 42rem);
	}
	figure {
		margin: 0;
	}
	figure img {
		width: 100%;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
		border-radius: var(--r-radius-cover);
		box-shadow: var(--r-shadow-cover);
	}
	figcaption a {
		color: inherit;
	}
	figcaption {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
		margin-top: 0.5rem;
	}
	h1 {
		font-size: clamp(2.25rem, 5vw, 3.5rem);
		line-height: 1.05;
		letter-spacing: -0.01em;
		font-weight: var(--r-weight-title);
	}
	.life {
		color: var(--r-text-muted);
		margin: 0.5rem 0 1.5rem;
	}
	.life b {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
	}
	.num,
	.section-h .n {
		font-variant-numeric: tabular-nums;
	}
	.bio p {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		line-height: 1.65;
		color: var(--r-text);
		text-wrap: pretty;
	}
	.bio p + p {
		margin-top: 0.9rem;
	}
	.src {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
		margin-top: 0.9rem;
	}
	.src a {
		color: var(--r-text-muted);
	}
	.section-h {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		margin: 2.75rem 0 1rem;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--r-border);
	}
	.section-h .n {
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
		margin-left: 0.5rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		gap: 1.75rem 1.5rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.grid li {
		max-inline-size: none;
	}
	@media (max-width: 48rem) {
		.top {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.25rem;
		}
		.top figure {
			max-width: 9rem;
		}
	}
	@media (max-width: 40rem) {
		.bio p {
			font-size: 1.0625rem;
		}
		h1 {
			font-size: clamp(2.25rem, 9vw, 2.75rem);
		}
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 1.25rem 0.9rem;
		}
	}
</style>
