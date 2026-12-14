<!--
	Book page (spec 002 US3): header with progress and actions, the description from Calibre, and
	genres (US6), details, then More like this (US5).
	Matches design-mocks/book.html.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import BookHeader from '#lib/components/BookHeader.svelte';
	import GenreChips from '#lib/components/GenreChips.svelte';
	import ReadNextShelf from '#lib/components/ReadNextShelf.svelte';
	import Voices from '#lib/components/Voices.svelte';
	import { fileSize } from '#lib/library/format.ts';
	import { IS_PUBLIC, pageTitle } from '#lib/library/index.ts';
	import { downloads, entryFor } from '#lib/offline/downloads.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The File row's size: the library's, else the downloaded copy's (spec 006 FR-006).
	let keptSize = $state<number | undefined>();
	$effect(() => {
		const id = data.book.book.id;
		const read = async () => (keptSize = (await entryFor(id))?.size);
		void read();
		downloads.addEventListener('change', read);
		return () => downloads.removeEventListener('change', read);
	});
	const fileBytes = $derived(data.file?.size ?? keptSize);
	const item = $derived(data.book);
	const author = $derived(item.book.authors[0]);
	const voices = $derived(item.book.voices ?? []);
	const allParas = $derived((item.book.description ?? '').split(/\n\s*\n/).filter(Boolean));
	/** A short closing credit ("Adapted from Wikipedia, CC BY-SA 4.0.") is set as the fine print. */
	const credit = $derived.by(() => {
		const last = allParas.at(-1)?.trim() ?? '';
		return allParas.length > 1 &&
			last.length < 120 &&
			/^(adapted from|from|courtesy of)\s/i.test(last)
			? last
			: null;
	});
	const paras = $derived(credit ? allParas.slice(0, -1) : allParas);
</script>

<svelte:head>
	<title>{pageTitle(item.book.title)}</title>
</svelte:head>

<main class="page">
	<nav class="crumbs" aria-label="Breadcrumb">
		<a href={resolve('/')}>Library</a>
		{#if author}<span aria-hidden="true">/</span><a
				href={resolve('/library/authors/[id]', { id: author.id })}>{author.name}</a
			>{/if}
	</nav>

	<BookHeader {item} file={data.file} />

	<div class="cols">
		<div>
			<!-- With no description, In its time takes About's place (spec 008 FR-044). -->
			{#if paras.length || !voices.length}
				<section aria-labelledby="about-h">
					<h2 id="about-h" class="section-h">About this book</h2>
					{#if paras.length}
						<div class="desc">
							{#each paras as p, i (i)}<p>{p}</p>{/each}
						</div>
						{#if credit}<p class="src">{credit}</p>{/if}
					{:else}
						<p class="text-text-muted">
							{IS_PUBLIC
								? 'There’s no description for this book yet.'
								: 'There’s no description for this book in Calibre.'}
						</p>
					{/if}
				</section>
			{/if}
			{#if voices.length}
				<section aria-labelledby="time-h">
					<h2 id="time-h" class="section-h">In its time</h2>
					{#key item.book.id}
						<Voices {voices} firstYear={item.book.firstYear} writers={data.writers} />
					{/key}
				</section>
			{/if}
		</div>
		<aside>
			{#if data.genres.length}
				<h2 class="section-h">Genres</h2>
				{#key item.book.id}
					<GenreChips bookId={item.book.id} genres={data.genres} />
				{/key}
			{/if}
			<h2 class="section-h">Details</h2>
			<dl class="details">
				{#if data.files.length}
					<!-- Spec 003 FR-012, owner-approved option B: save any stored format. -->
					<dt>Files</dt>
					<dd class="files">
						{#each data.files as f (f.format)}
							<span>
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an API file download, not a page -->
								<a href={f.url} download>{f.format}</a>
								<span class="size">{fileSize(f.size)}</span>
							</span>
						{/each}
					</dd>
				{/if}
				{#if !data.files.length && data.file}
					<!-- Spec 006 FR-006: the sample library lists no files, so show the readable one. -->
					<dt>File</dt>
					<dd>
						{data.file.format}{#if fileBytes}&nbsp;· {fileSize(fileBytes)}{/if}
					</dd>
				{/if}
				{#each item.details.filter((d) => d.value && d.value
							.trim()
							.toLowerCase() !== 'none') as d (d.label)}
					<dt>{d.label}</dt>
					<dd>{d.value}</dd>
				{/each}
			</dl>
		</aside>
	</div>

	{#key item.book.id}
		<ReadNextShelf
			title="More like this in your library"
			items={data.moreLike}
			url={`/api/ai/more-like/${encodeURIComponent(item.book.id)}`}
			variant="book"
		/>
	{/key}
</main>

<style>
	.page {
		padding: 1rem 0 4rem;
	}
	.crumbs {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: var(--r-text-sm);
		margin-bottom: 0.5rem;
		color: var(--r-text-muted);
	}
	.crumbs a {
		display: inline-flex;
		align-items: center;
		min-height: 1.75rem;
		color: var(--r-text-muted);
		text-decoration: none;
	}
	.crumbs a:hover {
		color: var(--r-ink);
		text-decoration: underline;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 40rem) minmax(0, 22rem);
		justify-content: space-between;
		gap: 4rem;
		margin-top: 1rem;
	}
	.section-h {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		margin: 2.5rem 0 1rem;
		padding-bottom: 0.4rem;
		border-bottom: 1px solid var(--r-border);
	}
	.desc {
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		line-height: 1.65;
	}
	.desc p + p {
		margin-top: 0.9em;
	}
	.src {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
		margin-top: 0.6rem;
	}
	.details {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.5rem 1.5rem;
		font-size: var(--r-text-sm);
		margin: 0;
	}
	.details dt {
		color: var(--r-text-muted);
		font-size: var(--r-text-xs);
	}
	.details dd {
		margin: 0;
	}
	.files {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.files a {
		display: inline-flex;
		align-items: center;
		min-height: 1.75rem;
		text-underline-offset: 0.2em;
	}
	@media (pointer: coarse) {
		.files a {
			min-height: var(--r-target);
		}
	}
	.files .size {
		color: var(--r-text-muted);
	}
	@media (max-width: 64rem) {
		.cols {
			grid-template-columns: 1fr;
			gap: 1rem;
		}
	}
</style>
