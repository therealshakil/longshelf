<!--
	The reader's progress bar, which you can drag (spec 014, mock design-mocks/reader-scrub.html). A
	label says where you'd land; the page waits until you let go. Pointers are handled here, so a drag
	can be cancelled; the keyboard and screen readers use the real slider underneath.
-->
<script lang="ts">
	import { nearestSpot, type Place, type Spot } from '#lib/reader/place-numbers.ts';
	import type { Scrub } from '#lib/reader/Reader.svelte';

	let {
		at,
		place,
		chapter = '',
		scrub,
		moving = $bindable(null),
		aimed = $bindable(),
		onGo
	}: {
		/** Where you are along the bar, 0 to 1. */
		at: number;
		place?: Place;
		chapter?: string;
		/** Absent until the book can be moved through. */
		scrub?: Scrub;
		/** How a move is being chosen, or null. Setting it to null cancels. */
		moving?: 'drag' | 'keys' | null;
		/** The place that would open. */
		aimed?: Place;
		onGo: (spot: Spot) => Promise<unknown>;
	} = $props();

	/** This close to the dot, in pixels, is your own place. */
	const NEAR = 4;
	const PAUSE = 150;

	let track = $state<HTMLDivElement>();
	let label = $state<HTMLDivElement>();
	let slider = $state<HTMLInputElement>();
	let aim = $state(0);
	/** Dragged up past the label: letting go stays put. */
	let away = $state(false);
	let found = $state<{ words: string; chapter?: string }>();
	/** The stop being opened: the dot waits there, not back where it came from. */
	let opening = $state<number>();
	let finger: number | null = null;

	const spots = $derived(scrub?.spots ?? []);
	const here = $derived.by(() => {
		const same = spots.findIndex(
			(s) => s.place.number === place?.number && s.place.before === place?.before
		);
		// "After page 358" has many stops with one name.
		return same < 0 || place?.before === 'After page' ? nearestSpot(spots, at) : same;
	});
	const stay = $derived(away || aim === here);
	const target = $derived(stay ? place : spots[aim]?.place);
	const named = $derived(
		stay ? chapter : spots[aim] ? (found?.chapter ?? scrub!.chapterAt(spots[aim])) : ''
	);
	const dot = $derived(
		moving && !stay ? spots[aim].at : !moving && opening !== undefined ? spots[opening].at : at
	);
	const say = (p?: Place) => (p ? `${p.before} ${p.number}` : '');

	$effect(() => {
		aimed = moving ? target : undefined;
	});
	$effect(() => {
		if (moving) return;
		finger = null;
		away = false;
	});
	// The first words there, once the aim has rested a moment.
	$effect(() => {
		const spot = spots[aim];
		found = undefined;
		if (!moving || stay || !spot) return;
		let gone = false;
		const wait = setTimeout(async () => {
			try {
				const seen = await scrub!.peek(spot);
				if (!gone) found = seen;
			} catch {
				// No words for this one; it still opens (US3 scenario 3).
			}
		}, PAUSE);
		return () => {
			gone = true;
			clearTimeout(wait);
		};
	});

	function start(how: 'drag' | 'keys') {
		scrub!.begin();
		aim = here;
		moving = how;
	}
	function follow(e: PointerEvent) {
		const r = track!.getBoundingClientRect();
		const x = e.clientX - r.left;
		aim = Math.abs(x - at * r.width) <= NEAR ? here : nearestSpot(spots, x / r.width);
		away = !!label && e.clientY < label.getBoundingClientRect().top - 12;
	}
	function down(e: PointerEvent) {
		if (!scrub || !e.isPrimary || e.button !== 0) return;
		track!.setPointerCapture(e.pointerId);
		start('drag');
		finger = e.pointerId;
		follow(e);
	}
	function up(e: PointerEvent) {
		if (finger !== e.pointerId || moving !== 'drag') return;
		follow(e);
		void open();
	}

	/** Open the place the label names. */
	export async function open() {
		const spot = stay ? undefined : spots[aim];
		const keys = moving === 'keys';
		const to = aim;
		moving = null;
		if (keys) slider?.focus();
		if (!spot) return;
		opening = to;
		try {
			await onGo(spot);
		} finally {
			if (opening === to) opening = undefined;
		}
	}

	/** The start of the next chapter, or of this one, or of the one before. */
	function chapterFrom(i: number, step: 1 | -1): number {
		const name = (n: number) => scrub!.chapterAt(spots[n]);
		let n = i + step;
		if (step > 0) while (n < spots.length - 1 && name(n) === name(i)) n++;
		else while (n > 0 && name(n - 1) === name(n)) n--;
		return Math.min(spots.length - 1, Math.max(0, n));
	}
	function key(e: KeyboardEvent) {
		if (!scrub || e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'Enter' && moving) {
			e.preventDefault();
			void open();
		} else if (e.key === 'PageDown' || e.key === 'PageUp') {
			e.preventDefault();
			if (!moving) start('keys');
			aim = chapterFrom(aim, e.key === 'PageDown' ? 1 : -1);
		}
	}
	function slide(e: Event & { currentTarget: HTMLInputElement }) {
		const to = Number(e.currentTarget.value);
		if (!moving) start('keys');
		aim = to;
	}
</script>

<!--
	The slider inside is the control for the keyboard and screen readers; this is its touch area. The
	capture listener sits on this element, where Svelte would put a plain one on the root: without it
	Chrome doesn't see a control here, and gives touches near its edge to the book or the place line.
-->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="track"
	class:moving
	class:ready={!!scrub}
	bind:this={track}
	onpointerdown={down}
	onpointermove={(e) => finger === e.pointerId && moving && follow(e)}
	onpointerup={up}
	onpointercancel={(e) => finger === e.pointerId && (moving = null)}
	onmousedowncapture={(e) => e.preventDefault()}
>
	<input
		type="range"
		min="0"
		max={Math.max(0, spots.length - 1)}
		value={moving ? aim : here}
		disabled={!scrub}
		aria-label="Move through the book"
		aria-valuetext={[
			say(moving ? target : place) + (place?.total ? ` of ${place.total}` : ''),
			moving ? named : chapter
		]
			.filter(Boolean)
			.join(', ')}
		bind:this={slider}
		oninput={slide}
		onkeydown={key}
	/>
	<div class="rail"><i style:width="{dot * 100}%"></i></div>
	{#if moving}<span class="from" style:left="{at * 100}%"></span>{/if}
	<span class="knob" style:left="{dot * 100}%"></span>
</div>
{#if moving}
	<!-- The slider says the same in words. -->
	<div class="label" aria-hidden="true" bind:this={label}>
		<div class="chapter">{away ? 'Let go to stay where you are' : named}</div>
		<div class="number">{say(target)}</div>
		<div class="words">{found?.words ?? ''}</div>
	</div>
{/if}

<style>
	.track {
		position: relative;
		height: 1.5rem; /* minimum target size (WCAG 2.5.8) */
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}
	.ready {
		cursor: pointer;
	}
	.moving {
		cursor: grabbing;
	}
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		pointer-events: none;
	}
	.rail {
		position: absolute;
		inset: calc(50% - 1px) 0 auto;
		height: 0.125rem;
		border-radius: 0.125rem;
		background: var(--r-border);
	}
	.rail i {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--r-text-muted);
	}
	.knob {
		position: absolute;
		top: 50%;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--r-text-muted);
		translate: -50% -50%;
	}
	.from {
		position: absolute;
		top: calc(50% - 0.375rem);
		width: 0.125rem;
		height: 0.75rem;
		margin-left: -1px;
		background: var(--r-ink);
	}
	.moving .rail,
	input:focus-visible ~ .rail {
		top: calc(50% - 0.125rem);
		height: 0.25rem;
	}
	.moving .knob,
	input:focus-visible ~ .knob {
		width: 1rem;
		height: 1rem;
		background: var(--r-ink);
	}
	input:focus-visible ~ .knob {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	@media (hover: hover) {
		.ready:hover .rail {
			top: calc(50% - 0.125rem);
			height: 0.25rem;
		}
		.ready:hover .knob {
			width: 1rem;
			height: 1rem;
			background: var(--r-ink);
		}
	}
	/* Thumbs (FR-016): taller, apart from the place line, and clear of the edges, where phones read a
	   back swipe. The route and Reader.svelte make the same room under the text. */
	@media (pointer: coarse) {
		.track {
			height: var(--r-target);
			margin: 0 2rem 0.5rem;
		}
		.knob {
			width: 0.75rem;
			height: 0.75rem;
		}
		.moving .knob,
		input:focus-visible ~ .knob {
			width: 1.25rem;
			height: 1.25rem;
		}
	}
	/* One size and one spot, so nothing shifts while the number changes. */
	.label {
		position: absolute;
		inset-inline: clamp(0.75rem, 3vw, 2rem);
		bottom: calc(100% + 0.5rem);
		max-width: 26rem;
		margin-inline: auto;
		padding: 0.8rem 1rem;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		background: var(--r-bg);
		box-shadow: var(--r-shadow-tile);
		pointer-events: none;
	}
	.chapter {
		height: 1.5em;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		line-height: 1.5;
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.number {
		line-height: 1.4;
		font-weight: var(--r-weight-strong);
		font-variant-numeric: tabular-nums;
		color: var(--r-ink);
	}
	.words {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		height: 3em;
		margin-top: 0.4rem;
		overflow: hidden;
		line-height: 1.5;
		font-family: var(--r-font-reading);
		color: var(--r-text);
	}
</style>
