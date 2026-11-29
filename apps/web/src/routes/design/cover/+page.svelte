<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import StatesGrid from '#lib/catalogue/StatesGrid.svelte';
	import Cover from '#lib/components/Cover.svelte';
	import { meta } from './meta';

	const book = (title: string, author: string, cover?: string) => ({
		title,
		authors: [{ name: author }],
		cover: cover ? { url: cover } : null
	});
	const dracula = book('Dracula', 'Bram Stoker', '/sample/covers/bram-stoker_dracula.jpg');
	const states = [
		{ name: 'Cover', book: dracula, width: 'w-40' },
		{
			name: 'No cover, large',
			note: 'book page',
			book: book('The Count of Monte Cristo', 'Alexandre Dumas'),
			width: 'w-64'
		},
		{
			name: 'No cover',
			note: 'shelf tile',
			book: book('Wuthering Heights', 'Emily Brontë'),
			width: 'w-36'
		},
		{
			name: 'Long title',
			book: book('The Strange Case of Dr. Jekyll and Mr. Hyde', 'Robert Louis Stevenson'),
			width: 'w-36'
		},
		{ name: 'Small', note: 'first letter only', book: book('The Odyssey', 'Homer'), width: 'w-15' },
		{
			name: 'Cover can’t load',
			book: book('Middlemarch', 'George Eliot', '/sample/covers/missing.jpg'),
			width: 'w-36'
		},
		{ name: 'Offline, not on this device', book: dracula, width: 'w-36', away: true },
		{
			name: 'Offline, no cover',
			book: book('Great Expectations', 'Charles Dickens'),
			width: 'w-36',
			away: true
		}
	];
</script>

<EntryPage {meta}>
	<StatesGrid {states}>
		{#snippet children(s)}
			<div class={s.width}><Cover book={s.book} away={s.away} /></div>
		{/snippet}
	</StatesGrid>
</EntryPage>
