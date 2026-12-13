<!--
	Go to a page or a location (spec 013 FR-011): a small box above the place line. It doesn't dim or
	block the page. Escape, or a tap anywhere else, closes it with nothing moved.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import type { PlaceKind } from '#lib/reader/place-numbers.ts';

	let {
		open = $bindable(false),
		kind,
		total,
		opener,
		onGo
	}: {
		open?: boolean;
		kind: PlaceKind;
		total: string;
		/** The place line: focus goes back to it. */
		opener?: HTMLElement;
		/** False if it's no place in this book; the box then stays open. */
		onGo: (typed: string) => Promise<boolean>;
	} = $props();

	const uid = $props.id();
	let box = $state<HTMLDivElement>();
	let field = $state<HTMLInputElement>();
	let typed = $state('');
	let invalid = $state<string | null>(null);
	const name = $derived(`Go to ${kind}`);

	$effect(() => {
		if (!open) return;
		typed = '';
		invalid = null;
		field?.focus();
		return () => void tick().then(() => opener?.focus());
	});

	async function go(e: SubmitEvent) {
		e.preventDefault();
		if (await onGo(typed)) {
			invalid = null;
			open = false;
		} else {
			const clean = typed.trim();
			invalid = clean
				? `No ${kind} “${clean}” in this book (1–${total}).`
				: `Enter a ${kind} (1–${total}).`;
			field?.select();
		}
	}

	function outside(e: PointerEvent) {
		const at = e.target as Node;
		if (open && !box?.contains(at) && !opener?.contains(at)) open = false;
	}
</script>

<svelte:window onpointerdown={outside} />

{#if open}
	<div class="goto" role="dialog" aria-label={name} bind:this={box}>
		<form onsubmit={go}>
			<label for="{uid}-field">{name}</label>
			<div class="row">
				<!-- Pages can be "xii", so only locations get the number keypad. -->
				<input
					id="{uid}-field"
					type="text"
					inputmode={kind === 'location' ? 'numeric' : 'text'}
					autocomplete="off"
					autocapitalize="off"
					enterkeyhint="go"
					aria-invalid={invalid ? 'true' : undefined}
					aria-describedby={invalid ? `${uid}-err ${uid}-total` : `${uid}-total`}
					bind:this={field}
					bind:value={typed}
					oninput={() => (invalid = null)}
				/>
				<span class="of" id="{uid}-total">of {total}</span>
				<button type="submit">Go</button>
			</div>
			{#if invalid}
				<p class="err" id="{uid}-err" role="status">{invalid}</p>
			{/if}
		</form>
	</div>
{/if}

<style>
	.goto {
		position: absolute;
		inset-inline-start: clamp(0.75rem, 3vw, 2rem);
		bottom: calc(100% + 0.5rem);
		width: min(17rem, calc(100vw - 1.5rem));
		padding: 0.9rem 1rem 1rem;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		background: var(--r-bg);
		box-shadow: var(--r-shadow-tile);
	}
	label {
		display: block;
		margin-bottom: 0.45rem;
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-strong);
		color: var(--r-text);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-variant-numeric: tabular-nums;
	}
	input {
		width: 5rem;
		height: var(--r-target);
		padding: 0 0.6rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-sm);
		background: var(--r-bg);
		color: var(--r-ink);
		font: inherit;
		font-variant-numeric: tabular-nums;
	}
	.of {
		color: var(--r-text-muted);
	}
	button {
		height: var(--r-target);
		margin-inline-start: auto;
		padding: 0 1rem;
		border: 0;
		border-radius: var(--r-radius-pill);
		background: var(--r-action);
		color: var(--r-on-accent);
		font: inherit;
		font-weight: var(--r-weight-strong);
		cursor: pointer;
	}
	.err {
		margin-top: 0.5rem;
		font-size: var(--r-text-xs);
		color: var(--r-accent);
	}
</style>
