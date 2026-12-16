<!--
	The site footer (approved mock design-mocks/about.html, 2026-12-09): one credit sentence naming
	Longshelf with a way in, then one row of plain links. Research (NN/g on footers; Standard Ebooks,
	Project Gutenberg, The Public Domain Review, LibriVox) found library footers work best short:
	no link columns, no social icons, the credit as a sentence rather than a "Powered by" badge.
	A public library says it's a Longshelf library and how to run one, links Longshelf to
	longshelf.org (spec 017 FR-013), keeps Source code in the footer nav, and links the page about
	reading on an e-reader, its OPDS feed included (spec 009 amendment 2) and, once it has a takedown
	address, the takedown page (approved mock design-mocks/takedown.html, 2026-12-14). The private
	one credits only.
	Not shown in the reader or the design catalogue (the layout leaves it out there).
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { LibraryInfo } from '#lib/library/info.ts';

	/** A public library's settings; null on the private one. */
	let { info }: { info: LibraryInfo | null } = $props();

	const SITE = 'https://longshelf.org/';
	const REPO = 'https://github.com/therealshakil/longshelf';
</script>

<footer class="foot">
	{#if info}
		<p class="credit">
			{info.name} runs on <a href={SITE} rel="noopener">Longshelf</a>, an open-source reader for
			<a href="https://calibre-ebook.com/" rel="noopener">Calibre</a> libraries. You can
			<a href="{REPO}/blob/main/docs/DEPLOY.md" rel="noopener">run one for your own books</a>.
		</p>
		<nav aria-label="Footer">
			<a href={resolve('/')}>Library</a>
			<a href={resolve('/about')}>About</a>
			<a href="{resolve('/about')}#privacy">Privacy</a>
			{#if info.takedown}<a href={resolve('/takedown')}>Takedown</a>{/if}
			<a href={resolve('/opds-feed')}>E-readers</a>
			<a href={REPO} rel="noopener">Source code</a>
		</nav>
	{:else}
		<p class="credit">
			<a href={REPO} rel="noopener">Longshelf</a>, an open-source reader for
			<a href="https://calibre-ebook.com/" rel="noopener">Calibre</a> libraries.
		</p>
		<nav aria-label="Footer">
			<a href={resolve('/settings/storage')}>Storage</a>
			<a href={REPO} rel="noopener">Source code</a>
		</nav>
	{/if}
</footer>

<style>
	.foot {
		margin-top: 2rem;
		border-top: 1px solid var(--r-border);
		padding: 2rem 0 2.5rem;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 1rem 3rem;
		align-items: baseline;
	}
	.credit {
		max-width: 38rem;
		font-family: var(--r-font-reading);
		font-size: 1.0625rem;
		line-height: 1.5;
		color: var(--r-text);
		text-wrap: pretty;
	}
	.credit a {
		color: var(--r-ink);
		font-weight: var(--r-weight-title);
		text-decoration-color: var(--r-accent);
		text-underline-offset: 0.2em;
	}
	.credit a:hover {
		color: var(--r-accent);
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
		font-size: 0.9375rem;
	}
	nav a {
		color: var(--r-text-muted);
		text-decoration: none;
		min-height: var(--r-target);
		display: inline-flex;
		align-items: center;
	}
	nav a:hover {
		color: var(--r-ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	@media (max-width: 40rem) {
		.foot {
			grid-template-columns: 1fr;
			gap: 0.75rem;
		}
		nav {
			gap: 0 0.9rem;
		}
	}
</style>
