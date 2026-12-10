<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import BackToTop from '#lib/components/BackToTop.svelte';
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<div id="demo-tabs" style="height: 1px"></div>
	<p class="text-text-muted">Scroll down this page and the button appears in the corner.</p>
	<div style="height: 200vh"></div>
	<BackToTop target="#demo-tabs" />
</EntryPage>
