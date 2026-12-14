<!--
	Reading the library on an e-reader (spec 009 FR-015, amendment 1): what the footer's "E-readers"
	link opens (named "OPDS feed" until amendment 2, 2026-12-14), since a browser shows the feed itself as code or a download. Option B of the approved
	mock, design-mocks/opds-options.html (owner, 2026-12-10): one book first, as it needs no new app,
	then the whole library with the feed's address. No setup steps; KOReader is linked out. Research
	and two councils in specs/009-public-opds/research.md R8.
-->
<script lang="ts">
	import { page } from '$app/state';
	import Copy from '@lucide/svelte/icons/copy';
	import Check from '@lucide/svelte/icons/check';
	import { libraryInfo } from '#lib/library/info.ts';

	const info = libraryInfo();
	const feed = $derived(`${page.url.origin}/opds`);
	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		try {
			await navigator.clipboard.writeText(feed);
		} catch {
			return; // No clipboard here: the address still selects in one tap.
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
	}
</script>

<svelte:head>
	<title>Read on your e-reader · {info.name}</title>
</svelte:head>

<main class="doc">
	<h1>Read on your e-reader</h1>
	<p class="lead">Every book here is free to keep, so take them wherever you read.</p>

	<h2>One book at a time</h2>
	<p>
		Each book’s page has a download button for its EPUB file. Copy it to your e-reader by cable, or
		let <a href="https://calibre-ebook.com/" rel="noopener">Calibre</a> move it for you. A Kindle takes
		EPUB through Amazon’s Send to Kindle.
	</p>

	<h2>The whole library: OPDS feed</h2>
	<p>
		If your reading app can open an OPDS catalog, give it this address. You can then browse, search
		and download from the library on the device itself.
	</p>
	<div class="addr">
		<code aria-label="Feed address">{feed}</code>
		<button type="button" onclick={copy} aria-label="Copy the feed address">
			{#if copied}<Check aria-hidden="true" class="done" />{:else}<Copy aria-hidden="true" />{/if}
		</button>
		<span class="sr-only" role="status">{copied ? 'Copied' : ''}</span>
	</div>
	<p>
		<a href="https://koreader.rocks/" rel="noopener">KOReader</a> is a good one to start with. It’s
		free, and runs on Kobo, PocketBook and Android, and on a Kindle once it’s jailbroken. Its
		<a href="https://koreader.rocks/user_guide/" rel="noopener">user guide</a> shows where catalogs go.
		Most other apps with an OPDS or catalog option will take the address too.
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
		margin-top: 1rem;
		font-size: 1.1875rem;
		line-height: 1.55;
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
	p a[href] {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
		text-decoration-color: var(--r-accent);
		text-underline-offset: 0.2em;
	}
	p a[href]:hover {
		color: var(--r-accent);
	}
	/* The address fits its own width (council): the one thing to take away, not a banner. */
	.addr {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		width: fit-content;
		max-width: 100%;
		margin: 1rem 0 1.25rem;
		padding: 0.25rem 0.25rem 0.25rem 0.9rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-md);
	}
	code {
		font-family: var(--r-font-ui);
		font-size: 1rem;
		font-weight: var(--r-weight-strong);
		color: var(--r-ink);
		user-select: all;
		-webkit-user-select: all;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	button {
		flex: none;
		display: grid;
		place-items: center;
		width: var(--r-target);
		height: var(--r-target);
		border-radius: var(--r-radius-sm);
		color: var(--r-text-muted);
	}
	button:hover {
		color: var(--r-ink);
		background: var(--r-accent-surface);
	}
	button :global(svg) {
		width: 1.25rem;
		height: 1.25rem;
	}
	button :global(.done) {
		color: var(--r-accent);
	}
</style>
