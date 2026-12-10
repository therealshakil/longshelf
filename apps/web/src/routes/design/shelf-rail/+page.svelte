<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import ShelfRail from '#lib/components/ShelfRail.svelte';
	const groups = ['A', 'B', 'C', 'D', 'E', 'M', 'P', 'S', 'W'].map((l) => ({
		key: l,
		label: l,
		short: l
	}));
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<p class="text-text-muted">The rail sits on the right edge of the window.</p>
	<ShelfRail {groups} idPrefix="rail-demo-" />
</EntryPage>
