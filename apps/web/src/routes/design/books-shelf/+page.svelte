<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import BooksShelf from '#lib/components/BooksShelf.svelte';
	import { PREF_DEFAULTS } from '#lib/library/prefs.ts';
	import { createSampleLibrary } from '@longshelf/shared/sample';
	import type { Book } from '@longshelf/shared/library';
	const lib = createSampleLibrary();
	let books: Book[] = $state([]);
	$effect(() => {
		lib.allBooks().then((b) => (books = b));
	});
	let prefs = $state({ ...PREF_DEFAULTS });
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<div id="library-tabs"></div>
	<BooksShelf books={books.slice(0, 24)} bind:prefs />
</EntryPage>
