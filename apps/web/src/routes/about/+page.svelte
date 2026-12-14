<!--
	About a public library (spec 008 FR-013): a page to read, at a reading measure. The library's
	figures first, then what's here, why it's free, where the books come from and privacy.
	Copy approved by the owner on 2026-12-09 (docs/showcase/about-draft.md); layout from the approved
	mock, design-mocks/about.html. Only the writers and the two relatives the copy mentions link out;
	the footer carries the site links, takedowns included, and the Longshelf credit.
-->
<script lang="ts">
	import AboutText from '#lib/page-text/AboutText.svelte';
	import { libraryInfo } from '#lib/library/info.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const info = libraryInfo();
</script>

<svelte:head>
	<title>About · {info.name}</title>
</svelte:head>

<AboutText
	name={info.name}
	books={data.books}
	writers={data.writers}
	languages={data.languages}
	addresses={data.writerIds}
/>
