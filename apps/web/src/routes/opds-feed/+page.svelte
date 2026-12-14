<!--
	Reading the library on an e-reader (spec 009 FR-015, amendment 1): what the footer's "E-readers"
	link opens (named "OPDS feed" until amendment 2, 2026-12-14), since a browser shows the feed itself as code or a download. Option B of the approved
	mock, design-mocks/opds-options.html (owner, 2026-12-10): one book first, as it needs no new app,
	then the whole library with the feed's address. No setup steps; KOReader is linked out. Research
	and two councils in specs/009-public-opds/research.md R8.
-->
<script lang="ts">
	import { page } from '$app/state';
	import EReaderText from '#lib/page-text/EReaderText.svelte';
	import { libraryInfo } from '#lib/library/info.ts';

	const info = libraryInfo();
</script>

<svelte:head>
	<title>Read on your e-reader · {info.name}</title>
</svelte:head>

<EReaderText feed="{page.url.origin}/opds" />
