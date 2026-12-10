<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import BookList from '#lib/components/BookList.svelte';
	import { createSampleLibrary } from '@longshelf/shared/sample';
	import type { Book } from '@longshelf/shared/library';
	const lib = createSampleLibrary();
	let books: Book[] = $state([]);
	$effect(() => {
		lib.allBooks().then((b) => (books = b));
	});
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<BookList books={books.slice(0, 8)} />
</EntryPage>
