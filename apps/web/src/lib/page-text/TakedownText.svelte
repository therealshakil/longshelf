<!--
	Asking for a book to be taken down: the text of /takedown, which holds its history and sources.
	The page's text, apart from its route so the server can send the same words (spec 016 R1).
-->
<script lang="ts">
	import { TAKEDOWN_DRAFT } from '#lib/library/info.ts';

	/** The address requests go to. */
	let { takedown }: { takedown: string } = $props();
</script>

<main class="doc">
	<h1>Ask for a book to be taken down</h1>
	<p>
		If you hold the rights to a book here, or think one shouldn’t be here, email
		<a href="mailto:{takedown}?{TAKEDOWN_DRAFT}">{takedown}</a>. Say which book, why, and how you’re
		connected to it.
	</p>
	<p>
		If you hold the rights, the book comes down while your request is checked. Anything else is read
		first. You’ll get a reply either way.
	</p>
	<p>
		Copies people have already downloaded can’t be taken back, and the edition stays at its source,
		such as Project Gutenberg.
	</p>
</main>

<style>
	.doc {
		max-width: 52rem;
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
	p {
		max-width: 40rem;
		margin-top: 0.9rem;
		font-size: 1.0625rem;
		line-height: 1.65;
		color: var(--r-text);
		text-wrap: pretty;
	}
	h1 + p {
		margin-top: 1.25rem;
	}
	a {
		color: var(--r-ink);
		font-weight: var(--r-weight-strong);
		text-decoration-color: var(--r-accent);
		text-underline-offset: 0.2em;
	}
	a:hover {
		color: var(--r-accent);
	}
</style>
