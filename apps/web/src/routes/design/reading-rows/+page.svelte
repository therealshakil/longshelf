<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import ReadingRows from '#lib/components/ReadingRows.svelte';
	import { createSampleLibrary } from '@longshelf/shared/sample';
	import type { Book } from '@longshelf/shared/library';
	const lib = createSampleLibrary();
	let books: Book[] = $state([]);
	$effect(() => {
		lib.allBooks().then((b) => (books = b));
	});
	const now = new Date().toISOString();
	const items = $derived(
		books.slice(0, 4).map((book, i) => ({
			book,
			positions: [
				{ bookId: book.id, source: 'this-device', percent: 20 + i * 15, readAt: now },
				...(i === 0 ? [{ bookId: book.id, source: 'kobo', percent: 50, readAt: now }] : [])
			]
		}))
	);
	import { meta } from './meta';
</script>

<EntryPage {meta}>
	<ReadingRows items={items as never} heading="Reading" />
</EntryPage>
