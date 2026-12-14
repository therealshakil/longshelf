<!--
	The reader's Text sheet (spec 010, approved mock design-mocks/reader-settings.html). From the
	bottom on phones, so the page stays in view above it, and from the right on wider screens; the
	page is never dimmed (FR-003, FR-004). Bits UI traps focus, closes on Escape or a tap outside,
	and returns focus to the Aa button (FR-007). Every change applies at once (FR-006) and to every
	book on this device.
-->
<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import Segmented from './Segmented.svelte';
	import ChoiceTiles from './ChoiceTiles.svelte';
	import {
		DEFAULTS,
		SIZES,
		stepSize,
		type Font,
		type ReaderSettings,
		type ReaderTheme
	} from '#lib/reader/settings.ts';
	import { READING_FONTS, fontById, fontKept } from '#lib/reader/fonts.ts';

	let {
		open = $bindable(false),
		settings = $bindable()
	}: { open?: boolean; settings: ReaderSettings } = $props();

	const phone = new MediaQuery('max-width: 40rem');
	let more = $state(false);
	let unavailable = $state<string | null>(null);

	// Closed each time the sheet opens (FR-012).
	$effect(() => {
		if (open) more = false;
	});

	// Offline, a font never fetched can't draw yet: say so quietly (research R11).
	$effect(() => {
		const font = fontById(settings.font);
		if (!open || navigator.onLine) {
			unavailable = null;
			return;
		}
		let live = true;
		void fontKept(font).then((kept) => {
			if (live) unavailable = kept ? null : font.name;
		});
		return () => {
			live = false;
		};
	});

	// The book's own fonts are one more choice in the font group (spec 010 FR-017, amended
	// 2026-12-11). `font` keeps the last tile chosen, so choosing a tile again brings it back.
	type FontChoice = Font | 'book';
	const fontOptions: { value: FontChoice; label: string; wide?: boolean; hint?: string }[] = [
		...READING_FONTS.map((f) => ({ value: f.id, label: f.name })),
		{ value: 'book', label: "Book's font", wide: true, hint: 'As the edition was designed' }
	];
	const getFont = (): FontChoice => (settings.ownFonts ? 'book' : settings.font);
	const setFont = (v: FontChoice) => {
		settings.ownFonts = v === 'book';
		if (v !== 'book') settings.font = v;
	};
	const previewFamily = (id: FontChoice) => `'Longshelf preview ${id}'`; // @font-face rules below
	const themeOptions: { value: ReaderTheme; label: string; aria?: string }[] = [
		{ value: 'system', label: 'System', aria: 'Match system' },
		{ value: 'paper', label: 'Paper' },
		{ value: 'night', label: 'Night' }
	];

	const reset = () => Object.assign(settings, DEFAULTS); // FR-018: no confirmation
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side={phone.current ? 'bottom' : 'right'}
		clearOverlay
		class="text-sheet gap-0 bg-bg p-0 {phone.current
			? 'phone rounded-t-2xl'
			: 'w-full sm:max-w-[26rem]'} {more ? 'more' : ''}"
	>
		{#if phone.current}<div class="grab" aria-hidden="true"></div>{/if}
		<Sheet.Header class={phone.current ? 'px-4 pt-1.5 pb-0.5' : 'px-6 pt-5 pb-2'}>
			<Sheet.Title
				class="title-reading leading-[1.1] text-ink {phone.current ? 'text-xl' : 'text-heading'}"
				>Text</Sheet.Title
			>
		</Sheet.Header>
		<div class="body">
			<div class="row">
				<span class="legend" id="text-size-label">Size</span>
				<div class="step" role="group" aria-labelledby="text-size-label">
					<button
						type="button"
						aria-label="Smaller text"
						disabled={settings.size === SIZES[0]}
						onclick={() => (settings.size = stepSize(settings.size, -1))}
					>
						<Minus aria-hidden="true" />
					</button>
					<output aria-live="polite">{settings.size} <small>px</small></output>
					<button
						type="button"
						aria-label="Larger text"
						disabled={settings.size === SIZES.at(-1)}
						onclick={() => (settings.size = stepSize(settings.size, 1))}
					>
						<Plus aria-hidden="true" />
					</button>
				</div>
			</div>

			<div class="row">
				<ChoiceTiles legend="Font" name="font" options={fontOptions} bind:value={getFont, setFont}>
					{#snippet visual(id)}
						<span class="aa" class:small={id === 'dyslexic'} style:font-family={previewFamily(id)}
							>Aa</span
						>
					{/snippet}
					{#snippet note()}
						{#if unavailable && !settings.ownFonts}
							<p class="note">{unavailable} comes back when you're online.</p>
						{/if}
					{/snippet}
				</ChoiceTiles>
			</div>

			<div class="row">
				<ChoiceTiles
					legend="Theme"
					name="theme"
					compact
					options={themeOptions}
					bind:value={settings.theme}
				>
					{#snippet visual(id)}
						<span class="swatch {id}" aria-hidden="true">Aa</span>
					{/snippet}
				</ChoiceTiles>
			</div>

			<div class="row">
				<Segmented
					legend="Page"
					name="page"
					bind:value={settings.page}
					options={[
						{ value: 'pages', label: 'Turn pages' },
						{ value: 'scroll', label: 'Scroll' }
					]}
				/>
			</div>

			<details class="more-box" bind:open={more}>
				<summary>More settings<ChevronDown aria-hidden="true" /></summary>
				<div class="row">
					<Segmented
						legend="Line spacing"
						name="spacing"
						bind:value={settings.spacing}
						options={[
							{ value: 'tight', label: 'Tight' },
							{ value: 'normal', label: 'Normal' },
							{ value: 'loose', label: 'Loose' }
						]}
					/>
				</div>
				<div class="row">
					<Segmented
						legend="Margins"
						name="margins"
						bind:value={settings.margins}
						options={[
							{ value: 'narrow', label: 'Narrow' },
							{ value: 'medium', label: 'Medium' },
							{ value: 'wide', label: 'Wide' }
						]}
					/>
				</div>
				<div class="row">
					<Segmented
						legend="Weight"
						name="weight"
						bind:value={settings.weight}
						options={[
							{ value: 'regular', label: 'Regular' },
							{ value: 'medium', label: 'Medium' },
							{ value: 'bold', label: 'Bold' }
						]}
					/>
				</div>
				<div class="row">
					<Segmented
						legend="Letter spacing"
						name="letters"
						bind:value={settings.letters}
						options={[
							{ value: 'normal', label: 'Normal' },
							{ value: 'wider', label: 'Wider' },
							{ value: 'widest', label: 'Widest' }
						]}
					/>
				</div>
				<div class="sub-group">
					<button
						type="button"
						class="row switch-row"
						role="switch"
						aria-checked={settings.justify}
						onclick={() => (settings.justify = !settings.justify)}
					>
						<span class="legend"
							>Justify<span class="hint">Even right edge, with hyphens</span></span
						>
						<span class="switch" aria-hidden="true"></span>
					</button>
					<button
						type="button"
						class="row switch-row"
						role="switch"
						aria-checked={settings.placeNumber}
						onclick={() => (settings.placeNumber = !settings.placeNumber)}
					>
						<span class="legend"
							>Page or location while reading<span class="hint"
								>A small number in the bottom margin</span
							></span
						>
						<span class="switch" aria-hidden="true"></span>
					</button>
				</div>
			</details>

			<button type="button" class="reset" onclick={reset}>Back to the defaults</button>
			<p class="foot">Settings apply to every book on this device.</p>
		</div>
	</Sheet.Content>
</Sheet.Root>

<style>
	/* The tiles' "Aa": two-glyph previews, fetched only when a tile shows them (FR-021). */
	@font-face {
		font-family: 'Longshelf preview literata';
		src: url('/fonts/preview/literata.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Longshelf preview source';
		src: url('/fonts/preview/source.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Longshelf preview garamond';
		src: url('/fonts/preview/garamond.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Longshelf preview gentium';
		src: url('/fonts/preview/gentium.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Longshelf preview atkinson';
		src: url('/fonts/preview/atkinson.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Longshelf preview dyslexic';
		src: url('/fonts/preview/dyslexic.woff2') format('woff2');
	}
	:global(.text-sheet.phone) {
		max-height: min(62svh, 34rem);
		border-top: 1px solid var(--r-border);
		padding-bottom: env(safe-area-inset-bottom);
	}
	:global(.text-sheet.phone.more) {
		max-height: 88svh;
	}
	.grab {
		width: 2.25rem;
		height: 0.25rem;
		margin: 0.5rem auto 0;
		border-radius: 0.125rem;
		background: var(--r-control);
		opacity: 0.6;
	}
	.body {
		display: flex;
		flex-direction: column;
		min-height: 0;
		padding: 0 1.5rem 1.5rem;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	:global(.text-sheet.phone) .body {
		padding: 0 1rem 1rem;
	}
	.row {
		padding: 0.8rem 0;
		border-bottom: 1px solid var(--r-border);
	}
	:global(.text-sheet.phone) .row {
		padding: 0.55rem 0;
	}
	.row:has(.step),
	.switch-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.switch-row {
		width: 100%;
		min-height: var(--r-target);
		border-inline: 0;
		border-top: 0;
		background: transparent;
		text-align: left;
		cursor: pointer;
	}
	.legend {
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-strong);
		color: var(--r-text);
	}
	.hint {
		display: block;
		margin-top: 0.1rem;
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
	}
	.step {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-variant-numeric: tabular-nums;
	}
	.step button {
		display: grid;
		place-items: center;
		width: var(--r-target);
		height: var(--r-target);
		border-radius: 50%;
		color: var(--r-ink);
	}
	.step button :global(svg) {
		width: 1.25rem;
		height: 1.25rem;
	}
	.step button:hover:not(:disabled) {
		background: var(--r-surface);
	}
	.step button:disabled {
		color: var(--r-control);
		cursor: default;
	}
	output {
		min-width: 3.5rem;
		font-weight: var(--r-weight-strong);
		text-align: center;
		color: var(--r-ink);
	}
	output small {
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-regular);
		color: var(--r-text-muted);
	}
	.aa {
		display: grid;
		place-items: center;
		height: 1.8rem;
		font-size: 1.5rem;
		line-height: 1;
	}
	.aa.small {
		font-size: 1.2rem;
	}
	:global(.text-sheet.phone) .aa {
		height: 1.5rem;
		font-size: 1.25rem;
	}
	:global(.text-sheet.phone) .aa.small {
		font-size: 1rem;
	}
	.swatch {
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 1.6rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-sm);
		font: var(--r-weight-title) var(--r-text-xs) var(--r-font-reading);
	}
	:global(.text-sheet.phone) .swatch {
		width: 1.75rem;
	}
	/* The swatches show each theme as it is, whatever theme is on now. */
	.swatch.paper {
		background: var(--r-swatch-paper);
		color: var(--r-swatch-paper-ink);
	}
	.swatch.night {
		background: var(--r-swatch-night);
		color: var(--r-swatch-night-ink);
	}
	.swatch.system {
		background: linear-gradient(90deg, var(--r-swatch-paper) 50%, var(--r-swatch-night) 50%);
		color: transparent;
	}
	.note {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.more-box {
		border-bottom: 1px solid var(--r-border);
	}
	.sub-group {
		margin-top: 0.5rem;
		padding-top: 0.25rem;
		border-top: 1px solid var(--r-border);
	}
	.sub-group .row:last-of-type {
		border-bottom: 0;
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: var(--r-target);
		padding: 0.4rem 0;
		font-weight: var(--r-weight-strong);
		color: var(--r-ink);
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary :global(svg) {
		width: 1.25rem;
		height: 1.25rem;
	}
	details[open] summary :global(svg) {
		transform: rotate(180deg);
	}
	.switch {
		position: relative;
		flex: none;
		width: 2.75rem;
		height: 1.6rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-pill);
		background: var(--r-surface);
	}
	.switch::after {
		content: '';
		position: absolute;
		top: 0.2rem;
		left: 0.2rem;
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 50%;
		background: var(--r-control);
	}
	.switch-row[aria-checked='true'] .switch {
		border-color: var(--r-action);
		background: var(--r-action);
	}
	.switch-row[aria-checked='true'] .switch::after {
		left: auto;
		right: 0.2rem;
		background: var(--r-on-accent);
	}
	.reset {
		align-self: flex-start;
		min-height: var(--r-target);
		font-weight: var(--r-weight-title);
		color: var(--r-text-muted);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.foot {
		font-size: var(--r-text-xs);
		color: var(--r-text-muted);
	}
	.step button:focus-visible,
	summary:focus-visible,
	.switch-row:focus-visible,
	.reset:focus-visible {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
</style>
