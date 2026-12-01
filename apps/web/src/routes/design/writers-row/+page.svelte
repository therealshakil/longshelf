<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import WritersRow from '#lib/components/WritersRow.svelte';
	import type { PageProps } from './$types';
	import { meta } from './meta';

	let { data }: PageProps = $props();
</script>

<EntryPage {meta}>
	<WritersRow authors={data.authors} />
</EntryPage>
