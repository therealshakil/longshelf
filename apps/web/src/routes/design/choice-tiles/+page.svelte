<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import ChoiceTiles from '#lib/components/ChoiceTiles.svelte';
	import { meta } from './meta';

	let theme = $state<'system' | 'paper' | 'night'>('paper');
	let font = $state<'serif' | 'sans' | 'book'>('serif');
</script>

<EntryPage {meta}>
	<div class="max-w-[24rem]">
		<ChoiceTiles
			legend="Theme"
			name="demo-theme"
			bind:value={theme}
			options={[
				{ value: 'system', label: 'System', aria: 'Match system' },
				{ value: 'paper', label: 'Paper' },
				{ value: 'night', label: 'Night' }
			]}
		>
			{#snippet visual(id)}
				<span class="swatch {id}" aria-hidden="true">Aa</span>
			{/snippet}
		</ChoiceTiles>
	</div>
	<div class="mt-8 max-w-[24rem]">
		<ChoiceTiles
			legend="Font, with a wide option"
			name="demo-font"
			bind:value={font}
			options={[
				{ value: 'serif', label: 'Serif' },
				{ value: 'sans', label: 'Sans' },
				{ value: 'book', label: "Book's font", wide: true, hint: 'As the edition was designed' }
			]}
		>
			{#snippet visual(id)}
				<span class="aa {id}" aria-hidden="true">Aa</span>
			{/snippet}
		</ChoiceTiles>
	</div>
</EntryPage>

<style>
	.swatch {
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 1.6rem;
		border: 1px solid var(--r-control);
		border-radius: 0.3rem;
		font: var(--r-weight-title) var(--r-text-xs) var(--r-font-reading);
	}
	.aa {
		font-size: 1.25rem;
		line-height: 1.5rem;
	}
	.aa.serif {
		font-family: var(--r-font-reading);
	}
	.paper {
		background: var(--r-swatch-paper);
		color: var(--r-swatch-paper-ink);
	}
	.night {
		background: var(--r-swatch-night);
		color: var(--r-swatch-night-ink);
	}
	.system {
		background: linear-gradient(90deg, var(--r-swatch-paper) 50%, var(--r-swatch-night) 50%);
		color: transparent;
	}
</style>
