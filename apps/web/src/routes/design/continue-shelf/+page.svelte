<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import ContinueShelf from '#lib/components/ContinueShelf.svelte';
	import { createSampleLibrary } from '@longshelf/shared/sample';
	import type { Book } from '@longshelf/shared/library';
	import { meta } from './meta';
	const lib = createSampleLibrary();
	let books: Book[] = $state([]);
	$effect(() => {
		lib.allBooks().then((b) => (books = b));
	});
	const now = new Date().toISOString();
	const items = $derived(
		books.slice(0, 5).map((book, i) => ({
			book,
			positions: [{ bookId: book.id, source: 'this-device', percent: 10 + i * 18, readAt: now }]
		}))
	);
</script>

<EntryPage {meta}>
	<ContinueShelf items={items as never} />
</EntryPage>
