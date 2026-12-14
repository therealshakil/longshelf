<!--
	Asking for a book to be taken down (spec 008 FR-013), from the footer's "Takedown" link. Three
	short paragraphs with the address inline: the approved mock, design-mocks/takedown.html (owner,
	2026-12-14). Research and councils in specs/008-public-showcase/research.md R13.
-->
<script lang="ts">
	import TakedownText from '#lib/page-text/TakedownText.svelte';
	import { libraryInfo } from '#lib/library/info.ts';

	const info = libraryInfo();
</script>

<svelte:head>
	<title>Takedown · {info.name}</title>
</svelte:head>

<TakedownText takedown={info.takedown} />
