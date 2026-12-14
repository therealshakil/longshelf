<!--
	A choice drawn as tiles, three across: each shows what it does (an "Aa" in its font, or a theme
	swatch) above its name (spec 010 FR-009, FR-010, research R10). Native radios, so arrow keys
	move between tiles and screen readers announce the choice.
-->
<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';

	let {
		legend,
		name,
		options,
		value = $bindable(),
		visual,
		compact = false,
		note
	}: {
		legend: string;
		name: string;
		/**
		 * `aria` names the option for assistive technology when its label is shorter. A `wide` option
		 * spans the row and shows `hint` beside its name in place of a visual.
		 */
		options: { value: T; label: string; aria?: string; wide?: boolean; hint?: string }[];
		value: T;
		visual: Snippet<[T]>;
		/** Visual and label side by side on phones (the theme row). */
		compact?: boolean;
		/** A quiet line under the tiles. */
		note?: Snippet;
	} = $props();
</script>

<div class="col">
	<span class="legend" id="{name}-label">{legend}</span>
	<div class="tiles" class:compact id={name} role="radiogroup" aria-labelledby="{name}-label">
		{#each options as o (o.value)}
			<label class:wide={o.wide}>
				<input
					class="sr-only"
					type="radio"
					{name}
					value={o.value}
					aria-label={o.aria}
					bind:group={value}
				/>
				<span class="tile">
					{#if o.wide}
						<span class="name">{o.label}</span>
						{#if o.hint}<span class="hint">{o.hint}</span>{/if}
					{:else}
						<span class="visual" aria-hidden="true">{@render visual(o.value)}</span>
						<span class="name">{o.label}</span>
					{/if}
				</span>
			</label>
		{/each}
	</div>
	{@render note?.()}
</div>

<style>
	/* Keeps each hidden radio inside its option. */
	label {
		position: relative;
		min-width: 0;
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.legend {
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-strong);
		color: var(--r-text);
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
	}
	.tile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		min-height: var(--r-target);
		padding: 0.55rem 0.25rem 0.5rem;
		border: 1px solid var(--r-border);
		border-radius: var(--r-radius-md);
		background: var(--r-surface);
		color: var(--r-ink);
		text-align: center;
		cursor: pointer;
	}
	.tile:hover {
		border-color: var(--r-control);
	}
	.visual {
		display: contents;
	}
	.wide {
		grid-column: 1 / -1;
	}
	.wide .tile {
		flex-direction: row;
		flex-wrap: wrap;
		justify-content: center;
		column-gap: 0.5rem;
		row-gap: 0;
	}
	.hint {
		font-size: var(--r-text-xs);
		line-height: 1.2;
		color: var(--r-text-muted);
	}
	.name {
		display: block;
		max-width: 100%;
		overflow: hidden;
		font-size: var(--r-text-xs);
		line-height: 1.2;
		color: var(--r-text-muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	input:checked + .tile {
		border-color: var(--r-accent);
		box-shadow: inset 0 0 0 1px var(--r-accent);
		background: var(--r-accent-surface);
	}
	input:checked + .tile .name {
		color: var(--r-accent);
		font-weight: var(--r-weight-strong);
	}
	input:focus-visible + .tile {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
	@media (max-width: 40rem) {
		.tiles {
			gap: 0.4rem;
		}
		.tile {
			gap: 0;
			padding: 0.3rem 0.25rem 0.35rem;
		}
		.compact .tile {
			flex-direction: row;
			justify-content: center;
			gap: 0.375rem;
			padding: 0.4rem 0.25rem;
		}
		.compact .name {
			font-size: var(--r-text-xs);
		}
	}
</style>
