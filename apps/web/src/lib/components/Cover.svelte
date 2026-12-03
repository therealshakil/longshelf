<!--
	A book's cover, or a calm stand-in when there isn't one (spec 006 US4, approved mock
	design-mocks/offline-mode.html section 5). The stand-in is a blind-tooled leather binding in the
	logo red (design-mocks/cover-leather.html, option A): title, a short rule, the author. It also shows when the cover can't load, which is how a
	never-seen cover behaves offline. At small sizes only the title's first letter shows.
	Fills its container's width at 2:3, so swapping image and binding never moves the layout.
	`away` fades the cover offline for a book that isn't on this device; text is the caller's job.
-->
<script lang="ts">
	import { coverInitial } from '#lib/library/format.ts';

	let {
		book,
		away = false,
		alt = '',
		lazy = true,
		large = false
	}: {
		book: {
			title: string;
			authors: { name: string }[];
			cover?: { url: string } | null;
		};
		away?: boolean;
		/** Only the book page's large cover is described; elsewhere it is decorative. */
		alt?: string;
		lazy?: boolean;
		/** The current book and the book page: the larger cover shadow. */
		large?: boolean;
	} = $props();

	let failed = $state(false);
	let img = $state<HTMLImageElement>();
	const url = $derived(book.cover?.url);
	// A new cover gets a new chance to load. A server-rendered image can fail before the page is
	// interactive, so its error event is missed: check once it is here.
	$effect(() => {
		void url;
		failed = false;
	});
	$effect(() => {
		if (img?.complete && img.naturalWidth === 0) failed = true;
	});
	const author = $derived(book.authors[0]?.name);
	/**
	 * The title's size, in % of the cover's width: 11.5 at most, smaller when its longest word
	 * wouldn't fit across the binding (73% of the width; a Literata semibold letter is about
	 * 0.68 em), so words are never split.
	 */
	const fit = $derived.by(() => {
		const longest = Math.max(1, ...book.title.split(/\s+/).map((w) => w.length));
		return Math.min(11.5, 73 / (longest * 0.68)).toFixed(2);
	});
</script>

<span class="cover" class:away class:large lang="en">
	{#if url && !failed}
		<img
			bind:this={img}
			src={url}
			{alt}
			loading={lazy ? 'lazy' : undefined}
			onerror={() => (failed = true)}
		/>
	{:else}
		<span class="bind" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
			<span class="frame" aria-hidden="true">
				<span class="bt" style:--fit="{fit}cqi">{book.title}</span>
				<span class="br"></span>
				{#if author}<span class="ba">{author}</span>{/if}
				<span class="bi">{coverInitial(book.title)}</span>
			</span>
		</span>
	{/if}
</span>

<style>
	.cover {
		display: block;
		width: 100%;
		container-type: inline-size;
	}
	img,
	.bind {
		display: block;
		width: 100%;
		aspect-ratio: 2 / 3;
		border-radius: var(--r-radius-cover);
		background: var(--r-surface);
		box-shadow: var(--r-shadow-tile);
	}
	img {
		object-fit: cover;
	}
	.large img,
	.large .bind {
		box-shadow: var(--r-shadow-cover);
	}
	.away img {
		opacity: var(--r-cover-away);
		filter: grayscale(1);
	}
	/* Blind-tooled leather in the logo red (approved 2026-12-03, design-mocks/cover-leather.html
	   option A): a soft light from the top left, the hinge groove near the spine, darkened edges,
	   and grain in light themes only. Frame and rule are pressed in, not printed. */
	.bind {
		position: relative;
		overflow: hidden;
		color: var(--r-on-leather);
		background:
			radial-gradient(120% 80% at 25% 15%, oklch(1 0 0 / 0.1), transparent 60%),
			linear-gradient(
				90deg,
				oklch(0 0 0 / 0.28),
				transparent 4%,
				transparent 7%,
				oklch(0 0 0 / 0.18) 7.6%,
				oklch(1 0 0 / 0.07) 8.4%,
				transparent 9.5%
			),
			var(--r-leather);
		box-shadow:
			var(--r-shadow-tile),
			inset 0 0 0 1px oklch(0 0 0 / 0.18),
			inset 0 0 6cqi oklch(0 0 0 / 0.25);
	}
	.large .bind {
		box-shadow:
			var(--r-shadow-cover),
			inset 0 0 0 1px oklch(0 0 0 / 0.18),
			inset 0 0 6cqi oklch(0 0 0 / 0.25);
	}
	.bind::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: multiply;
		background-image: var(--r-leather-grain);
	}
	/* Offline the binding steps back: grey leather, no lift. Its words keep their contrast. */
	.away .bind {
		filter: grayscale(1) brightness(1.08);
		box-shadow:
			inset 0 0 0 1px oklch(0 0 0 / 0.18),
			inset 0 0 6cqi oklch(0 0 0 / 0.25);
	}
	/* Padding in percent: container units on the container itself would refer to an outer one. */
	.frame {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 14% 12% 14% 15%;
	}
	.frame::before {
		content: '';
		position: absolute;
		inset: 5.5cqi 5.5cqi 5.5cqi 9.5cqi;
		border: 1px solid oklch(0 0 0 / 0.38);
		border-radius: 1px;
		box-shadow:
			0 1px 0 oklch(1 0 0 / 0.1),
			inset 0 1px 0 oklch(1 0 0 / 0.08);
	}
	.bt {
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		font-size: clamp(0.6rem, var(--fit), 2rem);
		line-height: 1.12;
		text-wrap: balance;
		display: -webkit-box;
		-webkit-line-clamp: 5;
		line-clamp: 5;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.br {
		display: block;
		width: 22cqi;
		height: 1px;
		background: oklch(0 0 0 / 0.38);
		box-shadow: 0 1px 0 oklch(1 0 0 / 0.12);
		margin: 8cqi 0 7cqi;
	}
	.ba {
		font-size: clamp(0.6rem, 8.5cqi, 1.15rem);
		font-weight: 500;
		line-height: 1.25;
		color: var(--r-on-leather-soft);
	}
	.bi {
		display: none;
		font-family: var(--r-font-reading);
		font-weight: var(--r-weight-title);
		font-size: 52cqi;
		line-height: 1;
		text-align: center;
	}
	@container (max-width: 5.5rem) {
		.bt,
		.br,
		.ba {
			display: none;
		}
		.bi {
			display: block;
		}
	}
</style>
