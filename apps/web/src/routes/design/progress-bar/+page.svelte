<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import { PlaceNumbers } from '#lib/reader/place-numbers.ts';
	import type { Scrub } from '#lib/reader/Reader.svelte';
	import { meta } from './meta';

	const numbers = new PlaceNumbers([{ size: 1340 * 1500 }], null);
	const chapter = (at: number) => `Chapter ${Math.floor(at * 86) + 1}`;
	let here = $state(412);
	const scrub: Scrub = {
		spots: numbers.spots(),
		begin: () => {},
		chapterAt: (spot) => chapter(spot.through),
		peek: async () => ({
			words:
				'In watching effects, if only of an electric battery, it is often necessary to change our place'
		}),
		go: async () => true
	};
</script>

<EntryPage {meta}>
	<div class="relative mt-40">
		<ProgressBar
			at={numbers.barAt(here)}
			place={numbers.location(here)}
			chapter={chapter(numbers.barAt(here))}
			{scrub}
			onGo={async (spot) => {
				if ('location' in spot.target) here = spot.target.location;
			}}
		/>
	</div>
</EntryPage>
