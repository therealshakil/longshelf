<!--
	About a public library (spec 008 FR-013, T030): a page to read, at a reading measure. What the
	collection is, the rule it follows and where that rule stops, where the books come from, how to
	ask for a takedown, and privacy. Words from the approved mock, design-mocks/showcase.html part 4;
	the name and takedown address are the deployment's settings.
-->
<script lang="ts">
	import Mail from '@lucide/svelte/icons/mail';
	import { libraryInfo } from '#lib/library/info.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const info = libraryInfo();
	const count = (n: number) => n.toLocaleString('en');
</script>

<svelte:head>
	<title>About · {info.name}</title>
</svelte:head>

<main class="doc">
	<h1>About {info.name}</h1>
	<p class="lead">
		A free library of books by writers of African descent: <span class="num"
			>{count(data.books)}</span
		>
		books by <span class="num">{count(data.writers)}</span> writers, in nine languages, from the 1760s
		to the 1930s.
	</p>

	<h2>What’s here</h2>
	<p>
		Novels, life stories, poems, plays, essays and histories, from North America, Europe, Latin
		America, the Caribbean, Britain and Africa. Every book is by the person named as its author;
		books someone only edited or translated are left out.
	</p>
	<p>
		Africa has one book so far. Few books by African writers from before 1931 have free editions
		yet, and more are being looked for.
	</p>

	<h2>Free to read, under US law</h2>
	<p>
		Every book here is in the public domain in the United States. That means it was published in
		1930 or earlier, or its copyright was never renewed. Each 1 January another year’s books join.
	</p>
	<p>
		Many countries protect books for longer, often until 70 years after the author died. If you’re
		outside the US, check your own country’s rules before you share or reprint a book from here.
	</p>

	<h2>Where the books come from</h2>
	<p>Each book’s page names its edition. They come from three places:</p>
	<ul class="srcs">
		<li>
			<b><a href="https://standardebooks.org" rel="noopener">Standard Ebooks</a></b>
			<span
				>Carefully edited editions of public-domain books. Their own work is dedicated to the public
				domain.</span
			>
		</li>
		<li>
			<b><a href="https://www.gutenberg.org" rel="noopener">Project Gutenberg</a></b>
			<span>The oldest free ebook library, with volunteer-made editions in many languages.</span>
		</li>
		<li>
			<b
				><a href="https://web.archive.org/web/2026/https://docsouth.unc.edu/" rel="noopener"
					>Documenting the American South</a
				></b
			>
			<span
				>Texts from the University Library at the University of North Carolina at Chapel Hill, used
				under CC BY 4.0. Their ebooks were made here from those texts.</span
			>
		</li>
	</ul>

	{#if info.takedown}
		<h2>Asking for a book to be taken down</h2>
		<p>
			If you hold the rights to a book here, or think one shouldn’t be here, write with its title
			and the reason. Every request is read and answered.
		</p>
		<a class="mail" href="mailto:{info.takedown}"
			><Mail class="size-[1.125rem]" aria-hidden="true" />{info.takedown}</a
		>
	{/if}

	<h2>Your privacy</h2>
	<p>
		There’s no account and there are no cookies. Your place in a book is kept in this browser only,
		and never sent anywhere. The site’s host, Cloudflare, keeps its usual request logs.
	</p>

	<p class="small">
		This library runs on <a href="https://github.com/therealshakil/longshelf" rel="noopener"
			>Longshelf</a
		>, an open-source reader for Calibre libraries.
	</p>
</main>

<style>
	.doc {
		max-width: 40rem;
		padding: 1.5rem 0 4rem;
	}
	h1 {
		font-family: var(--r-font-reading);
		font-size: clamp(2rem, 4.5vw, 3rem);
		line-height: 1.08;
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	.lead {
		font-family: var(--r-font-reading);
		font-size: 1.25rem;
		line-height: 1.5;
		color: var(--r-ink);
		margin-top: 1rem;
		text-wrap: pretty;
	}
	.num {
		font-variant-numeric: tabular-nums;
	}
	h2 {
		font-family: var(--r-font-reading);
		font-size: 1.375rem;
		line-height: 1.25;
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
		margin: 2.75rem 0 0.75rem;
	}
	p {
		font-size: 1.0625rem;
		line-height: 1.65;
		color: var(--r-text);
		text-wrap: pretty;
	}
	p + p {
		margin-top: 0.9rem;
	}
	a {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
	}
	.srcs {
		margin: 1rem 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--r-border);
	}
	.srcs li {
		display: grid;
		grid-template-columns: minmax(0, 13rem) 1fr;
		gap: 0.25rem 1.5rem;
		padding: 1rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	.srcs b {
		font-family: var(--r-font-reading);
		font-size: 1.0625rem;
		line-height: 1.35;
		font-weight: var(--r-weight-title);
	}
	.srcs b a {
		color: var(--r-ink);
		font-weight: var(--r-weight-title);
	}
	.srcs span {
		color: var(--r-text);
		font-size: 1rem;
		line-height: 1.55;
	}
	.mail {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		margin-top: 1rem;
		min-height: var(--r-target);
		padding: 0 1.25rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-pill);
		color: var(--r-ink);
		text-decoration: none;
	}
	.mail:hover {
		background: color-mix(in oklab, var(--r-bg), var(--r-ink) 6%);
	}
	.small {
		font-size: 0.9375rem;
		color: var(--r-text-muted);
		margin-top: 2.75rem;
	}
	@media (max-width: 40rem) {
		.srcs li {
			grid-template-columns: 1fr;
		}
	}
</style>
