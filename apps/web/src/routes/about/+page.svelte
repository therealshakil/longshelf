<!--
	About a public library (spec 008 FR-013): a page to read, at a reading measure. The library's
	figures first, then what's here, why it's free, where the books come from, takedowns and privacy.
	Copy approved by the owner on 2026-12-09 (docs/showcase/about-draft.md); layout from the approved
	mock, design-mocks/about.html. Only the writers and the two relatives the copy mentions link out;
	the footer carries the site links and the Longshelf credit.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import Mail from '@lucide/svelte/icons/mail';
	import { libraryInfo } from '#lib/library/info.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const info = libraryInfo();
	const count = (n: number) => n.toLocaleString('en');
	/** A writer's page, found by their Calibre name; undefined shows the name as plain text. */
	const writer = (name: string) => {
		const id = data.writerIds[name];
		return id ? resolve('/library/authors/[id]', { id }) : undefined;
	};
</script>

<svelte:head>
	<title>About · {info.name}</title>
</svelte:head>

<main class="doc">
	<h1>About {info.name}</h1>
	<dl class="figs" aria-label="The library in figures">
		<div>
			<dt>books</dt>
			<dd>{count(data.books)}</dd>
		</div>
		<div>
			<dt>writers</dt>
			<dd>{count(data.writers)}</dd>
		</div>
		{#if data.languages > 1}
			<div>
				<dt>languages</dt>
				<dd>{count(data.languages)}</dd>
			</div>
		{/if}
		<div>
			<dt>first published</dt>
			<dd>1760s–1930s</dd>
		</div>
	</dl>

	<h2>What’s here</h2>
	<p>
		A collection of works by authors from the African diaspora that are freely available in the
		public domain.
	</p>
	<p>
		Some of the writers you’d expect: <a href={writer('Phillis Wheatley')}>Phillis Wheatley</a>,
		<a href={writer('Frederick Douglass')}>Frederick Douglass</a>,
		<a href={writer('W. E. B. Du Bois')}>W. E. B. Du Bois</a>. Some you might not.
		<a href={writer('Alexander Pushkin')}>Alexander Pushkin</a>’s
		<a href="https://en.wikipedia.org/wiki/Abram_Petrovich_Gannibal" rel="noopener"
			>great-grandfather</a
		>
		was taken from Africa as a boy and raised at the Russian court.
		<a href={writer('Alexandre Dumas (père)')}>Alexandre Dumas</a>’s
		<a href="https://en.wikipedia.org/wiki/Marie-Cessette_Dumas" rel="noopener">grandmother</a> was
		enslaved in Saint-Domingue. Their books are here too, along with
		<a href={writer('Machado de Assis')}>Machado de Assis</a> and others from Europe and Latin America.
	</p>
	<p>
		Most books are in English, but not all.{#if data.finnish}
			There are {count(data.finnish)} in Finnish, mostly Dumas and Pushkin, because Finnish volunteers
			at Project Gutenberg made so many of them.{/if}
	</p>
	<p>
		Each book is by the person whose name is on it. Books that someone only edited or translated
		aren’t included.
	</p>
	<p>
		The Africa shelf is still small, starting with <a href={writer('Sol Plaatje')}>Sol Plaatje</a>’s
		<i>Native Life in South Africa</i>, from 1916. Few books by African writers from before 1931
		have free editions yet. More will be added as they’re found.
	</p>

	<h2>Why it’s free</h2>
	<p>
		Everything here is out of copyright in the United States. Mostly that means it came out in 1930
		or earlier. Each January, another year’s books are added.
	</p>
	<p>
		Other countries can be stricter, often 70 years after the writer died. If you’re outside the US,
		check your own rules before you reprint or share a book.
	</p>

	<h2>Where the books come from</h2>
	<p>Each book’s page names its edition. There are three sources:</p>
	<ul class="srcs">
		<li>
			<b>Standard Ebooks</b>
			<span
				>Volunteers who proofread and typeset public-domain books with care, then give their work
				away.</span
			>
		</li>
		<li>
			<b>Project Gutenberg</b>
			<span>The oldest of them, since 1971, with volunteer editions in dozens of languages.</span>
		</li>
		<li>
			<b>Documenting the American South</b>
			<span
				>Texts from the University of North Carolina at Chapel Hill, under CC BY 4.0. The ebooks
				here were made from those texts.</span
			>
		</li>
	</ul>

	{#if info.takedown}
		<h2>If a book shouldn’t be here</h2>
		<p>
			If you hold the rights to a book here, or think one shouldn’t be here, write in with its title
			and why. You’ll get a reply.
		</p>
		<a class="mail" href="mailto:{info.takedown}"
			><Mail class="size-[1.125rem]" aria-hidden="true" />{info.takedown}</a
		>
	{/if}

	<h2 id="privacy">Your privacy</h2>
	<p>No account, no cookies. Your place in a book stays in this browser and isn’t sent anywhere.</p>
</main>

<style>
	/* The figures may run wider than the reading measure; the text keeps to it. */
	.doc {
		max-width: 52rem;
		padding: 1.5rem 0 4rem;
	}
	.doc > p,
	.doc > h2,
	.doc > ul {
		max-width: 40rem;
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
	/* The library in four figures: one typeset line, figures bold, words beside them. Not tiles. */
	.figs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 2rem;
		width: max-content;
		max-width: 100%;
		margin: 1.25rem 0 0;
		padding: 1rem 0;
		border-block: 1px solid var(--r-border);
		font-family: var(--r-font-reading);
		font-size: 1.25rem;
		line-height: 1.3;
		color: var(--r-text-muted);
	}
	.figs div {
		display: flex;
		align-items: baseline;
		gap: 0.45rem;
	}
	.figs dd {
		order: -1;
		margin: 0;
		font-weight: 700;
		font-size: 1.75rem;
		color: var(--r-ink);
		font-variant-numeric: lining-nums tabular-nums;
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
	p a[href] {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
		text-decoration-color: var(--r-accent);
		text-underline-offset: 0.2em;
	}
	p a[href]:hover {
		color: var(--r-accent);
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
		color: var(--r-ink);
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
	@media (max-width: 40rem) {
		.figs {
			gap: 0.5rem 1.5rem;
		}
		.figs dd {
			font-size: 1.5rem;
		}
		.srcs li {
			grid-template-columns: 1fr;
		}
	}
</style>
