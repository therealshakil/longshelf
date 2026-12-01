<!--
	The lower half of a public library's writer page (spec 008 amendment 2, FR-028 to FR-031;
	design-mocks/showcase.html part 2): works not here yet with their reason, life and places,
	related writers in the library and beyond it, and where to read more. Each part is left out,
	not shown empty, when nothing was found. Links leaving the site say so.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import { shortWorkList, type Author } from '@longshelf/shared/library';

	let {
		author,
		portraits = {}
	}: {
		author: Author;
		/** Portrait URLs of related writers in the library, by author id. */
		portraits?: Record<string, string>;
	} = $props();

	let expandedFor = $state<string | null>(null);
	const expanded = $derived(expandedFor === author.id);
	const notHere = $derived(author.bibliography.filter((w) => !w.ownedBookId));
	const shortList = $derived(shortWorkList(notHere));
	const works = $derived(expanded ? notHere : shortList);
	const here = $derived(author.related?.filter((r) => r.authorId) ?? []);
	const beyond = $derived(author.related?.filter((r) => r.href) ?? []);
</script>

{#if notHere.length || author.places?.length}
	<div class="cols">
		{#if notHere.length}
			<section aria-labelledby="not-here">
				<h2 class="section-h" id="not-here">Not here yet</h2>
				<ol class="bib">
					{#each works as w (w.title)}
						<li>
							<span class="y">{w.year ?? '—'}</span>
							<span class="t">{w.title}</span>
							<span class="s">{w.reason ?? ''}</span>
						</li>
					{/each}
				</ol>
				{#if shortList.length < notHere.length}
					<button
						type="button"
						class="more"
						class:open={expanded}
						aria-expanded={expanded}
						onclick={() => (expandedFor = expanded ? null : author.id)}
					>
						{expanded ? 'Show fewer' : 'Show all'}
						{#if !expanded}<span>{notHere.length} works</span>{/if}
					</button>
				{/if}
			</section>
		{/if}
		{#if author.places?.length}
			<section aria-labelledby="places">
				<h2 class="section-h" id="places">Life and places</h2>
				<ol class="places">
					{#each author.places as p, i (i)}
						<li>
							<span class="y">{p.year ?? ''}</span>
							<span><b>{p.place}</b><span>{p.label}</span></span>
						</li>
					{/each}
				</ol>
			</section>
		{/if}
	</div>
{/if}

{#if here.length || beyond.length}
	<h2 class="section-h">Related writers</h2>
	{#if here.length}
		<h3 class="sub-h">In this library</h3>
		<ul class="rel">
			{#each here as r (r.authorId)}
				<li>
					<a href={resolve('/library/authors/[id]', { id: r.authorId! })}>
						{#if portraits[r.authorId!]}
							<img src={portraits[r.authorId!]} alt="" />
						{:else}
							<span class="ph" aria-hidden="true">{r.name.charAt(0)}</span>
						{/if}
						<span
							><b>{r.name}</b>{#if r.note}<span>{r.note}</span>{/if}</span
						>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
	{#if beyond.length}
		<h3 class="sub-h">Beyond this library</h3>
		<ul class="rel">
			{#each beyond as r (r.href)}
				<li>
					<a
						href={r.href}
						rel="external noopener"
						aria-label="{r.name}, on Wikipedia, leaves this site"
					>
						<span class="ph out" aria-hidden="true"><ArrowUpRight /></span>
						<span><b>{r.name}</b><span>{r.note ? `${r.note} · Wikipedia` : 'Wikipedia'}</span></span
						>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
{/if}

{#if author.links?.length}
	<h2 class="section-h">Read more</h2>
	<div class="ext">
		{#each author.links as l (l.href)}
			<a href={l.href} rel="external noopener" aria-label="{l.label}, leaves this site"
				>{l.label} <ArrowUpRight aria-hidden="true" /></a
			>
		{/each}
	</div>
{/if}

<style>
	.section-h {
		font-size: var(--r-text-xl);
		font-weight: var(--r-weight-title);
		margin: 2.75rem 0 1rem;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--r-border);
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 20rem);
		gap: 0 4rem;
		margin-top: 1rem;
	}
	.cols:has(> section:only-child) {
		grid-template-columns: minmax(0, 1fr);
	}
	.bib,
	.places,
	.rel {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.bib li,
	.places li,
	.rel li {
		max-inline-size: none;
	}
	.bib li {
		display: grid;
		grid-template-columns: 3.25rem minmax(0, 1fr) auto;
		gap: 1rem;
		align-items: baseline;
		padding: 0.65rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	.y {
		font-size: var(--r-text-sm);
		color: var(--r-text-muted);
		font-variant-numeric: tabular-nums;
	}
	.t {
		font-family: var(--r-font-reading);
		font-size: 1.0625rem;
		line-height: 1.3;
		color: var(--r-text-muted);
	}
	.s {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
		text-align: right;
	}
	.places li {
		display: grid;
		grid-template-columns: 3.25rem minmax(0, 1fr);
		gap: 1rem;
		align-items: baseline;
		padding: 0.6rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	.places b {
		display: block;
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		line-height: 1.3;
		color: var(--r-ink);
	}
	.places b + span {
		font-size: var(--r-text-sm);
		color: var(--r-text);
	}
	.sub-h {
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
		margin: 1.25rem 0 0.25rem;
	}
	.rel {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 0.25rem 2rem;
	}
	.rel li {
		border-bottom: 1px solid var(--r-border);
	}
	.rel a {
		display: grid;
		grid-template-columns: 3rem minmax(0, 1fr);
		gap: 0.9rem;
		align-items: center;
		padding: 0.6rem 0;
		text-decoration: none;
	}
	.rel img,
	.rel .ph {
		width: 3rem;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		object-position: top;
		border-radius: var(--r-radius-cover);
		background: var(--r-surface);
	}
	.rel .ph {
		display: grid;
		place-items: center;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		color: var(--r-text-muted);
	}
	.rel .ph.out :global(svg) {
		width: 1.125rem;
		height: 1.125rem;
	}
	.rel b {
		display: block;
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		line-height: 1.25;
		color: var(--r-ink);
	}
	.rel a:hover b {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 1px;
	}
	.rel b + span {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.ext {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.ext a {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: var(--r-target);
		padding: 0 1rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-pill);
		color: var(--r-ink);
		text-decoration: none;
		font-weight: var(--r-weight-strong);
		font-size: var(--r-text-sm);
	}
	.ext a:hover {
		background: var(--r-surface);
	}
	.ext :global(svg) {
		width: 0.875rem;
		height: 0.875rem;
		color: var(--r-text-muted);
	}
	.more {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: var(--r-target);
		margin-top: 0.75rem;
		padding: 0;
		background: none;
		border: 0;
		cursor: pointer;
		font-family: var(--r-font-reading);
		font-size: var(--r-text-lg);
		font-weight: var(--r-weight-title);
		color: var(--r-ink);
	}
	.more:hover {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.more::before {
		content: '';
		width: 0.5rem;
		height: 0.5rem;
		margin: 0 0.25rem 0 0.1rem;
		border-right: 0.125rem solid var(--r-text-muted);
		border-bottom: 0.125rem solid var(--r-text-muted);
		transform: rotate(45deg);
	}
	.more.open::before {
		transform: rotate(-135deg);
	}
	.more span {
		font-family: var(--r-font-ui);
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
	}
	.section-h + .sub-h {
		margin-top: 0;
	}
	@media (max-width: 48rem) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 40rem) {
		/* The reason goes under the title, so the title keeps the width. */
		.bib li {
			grid-template-columns: 3.25rem minmax(0, 1fr);
			row-gap: 0.15rem;
		}
		.bib .s {
			grid-column: 2;
			text-align: left;
		}
	}
</style>
