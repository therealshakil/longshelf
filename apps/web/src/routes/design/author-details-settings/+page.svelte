<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import AuthorDetailsSettings from '#lib/components/AuthorDetailsSettings.svelte';
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<AuthorDetailsSettings
		preview={{
			enabled: true,
			authorsWithDetails: 142,
			authorsTotal: 341,
			booksWaiting: 12,
			lastRunAt: new Date(Date.now() - 10 * 60_000).toISOString(),
			resting: ['wikidata']
		}}
	/>
</EntryPage>
