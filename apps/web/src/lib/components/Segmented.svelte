<!--
	A small set of choices side by side (a radio group), the chosen one filled. Used for reader
	settings. One row of equal-width options that never wraps (spec 010 FR-005), with its label
	beside it. Native radios, so arrow keys move between options.
-->
<script lang="ts" generics="T extends string">
	let {
		legend,
		name,
		options,
		value = $bindable()
	}: {
		legend: string;
		name: string;
		options: { value: T; label: string }[];
		value: T;
	} = $props();
</script>

<div class="row">
	<span class="legend" id="{name}-label">{legend}</span>
	<div class="seg" id={name} role="radiogroup" aria-labelledby="{name}-label">
		{#each options as o (o.value)}
			<label>
				<input class="sr-only" type="radio" {name} value={o.value} bind:group={value} />
				<span>{o.label}</span>
			</label>
		{/each}
	</div>
</div>

<style>
	/* Keeps each hidden radio inside its option. */
	label {
		position: relative;
		min-width: 0;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.legend {
		flex: none;
		font-size: var(--r-text-xs);
		font-weight: var(--r-weight-strong);
		color: var(--r-text);
	}
	.seg {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		flex: 1;
		max-width: 15rem;
		padding: 0.2rem;
		border: 1px solid var(--r-control);
		border-radius: var(--r-radius-pill);
	}
	label span {
		display: block;
		height: 2.25rem;
		padding: 0 0.5rem;
		border-radius: var(--r-radius-pill);
		font-size: var(--r-text-sm);
		line-height: 2.25rem;
		text-align: center;
		white-space: nowrap;
		color: var(--r-text-muted);
		cursor: pointer;
	}
	label span:hover {
		color: var(--r-ink);
	}
	input:checked + span {
		background: var(--r-action);
		color: var(--r-on-accent);
		font-weight: var(--r-weight-strong);
	}
	input:focus-visible + span {
		outline: var(--r-focus-width) solid var(--r-focus);
		outline-offset: var(--r-focus-offset);
	}
</style>
