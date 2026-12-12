<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import GoToPlace from '#lib/components/GoToPlace.svelte';
	import { meta } from './meta';

	let open = $state(false);
	let opener = $state<HTMLButtonElement>();
</script>

<EntryPage {meta}>
	<div class="relative mt-40">
		<button
			type="button"
			class="rounded-pill border border-control px-4 py-2"
			bind:this={opener}
			aria-expanded={open}
			onclick={() => (open = !open)}>Location 412 of 1,340</button
		>
		<GoToPlace bind:open kind="location" total="1,340" {opener} onGo={async (t) => t !== ''} />
	</div>
</EntryPage>
