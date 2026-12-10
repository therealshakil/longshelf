<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import LibraryTabs, { ALL_TABS, type TabId } from '#lib/components/LibraryTabs.svelte';
	let tab: TabId = $state('books');
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<LibraryTabs tabs={ALL_TABS} current={tab} onSelect={(id) => (tab = id)}>
		{#snippet panel(id)}<p class="text-text-muted">
				The “{id}” tab’s content shows here.
			</p>{/snippet}
	</LibraryTabs>
</EntryPage>
