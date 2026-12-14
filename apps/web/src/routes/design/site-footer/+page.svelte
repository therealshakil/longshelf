<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { meta } from './meta';

	const info = { name: 'Longshelf Diaspora', tagline: '', takedown: 'takedown@longshelf.org' };
</script>

<EntryPage {meta}>
	<p class="text-text-muted">A public library:</p>
	<SiteFooter {info} />
	<p class="mt-8 text-text-muted">The private library:</p>
	<SiteFooter info={null} />
</EntryPage>
