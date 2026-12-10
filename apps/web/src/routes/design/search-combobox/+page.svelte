<script lang="ts">
	import type { Author, Book, ReadStatus } from '@longshelf/shared/library';
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import StatesGrid from '#lib/catalogue/StatesGrid.svelte';
	import SearchCombobox, {
		type AutocompleteSampleData
	} from '#lib/components/SearchCombobox.svelte';
	import type { WriterEntry } from '#lib/search/suggest.ts';
	import { meta } from './meta';

	const authors: WriterEntry[] = [
		{
			author: {
				id: 'jane-austen',
				name: 'Jane Austen',
				sort: 'Austen, Jane',
				lifeDates: '1775–1817',
				bibliography: []
			} as Author,
			bookCount: 6
		},
		{
			author: {
				id: 'charlotte-bronte',
				name: 'Charlotte Brontë',
				sort: 'Brontë, Charlotte',
				lifeDates: '1816–1855',
				bibliography: []
			} as Author,
			bookCount: 2
		}
	];

	const books: Book[] = [
		{
			id: 'jane-austen_pride-and-prejudice',
			title: 'Pride and Prejudice',
			authors: [{ id: 'jane-austen', name: 'Jane Austen', sort: 'Austen, Jane' }],
			cover: {
				url: '/sample/covers/jane-austen_pride-and-prejudice.jpg',
				alt: 'Cover of Pride and Prejudice'
			},
			tags: ['Classic', 'Regency'],
			formats: ['EPUB'],
			addedAt: '2026-01-01',
			firstYear: '1813'
		},
		{
			id: 'charlotte-bronte_jane-eyre',
			title: 'Jane Eyre',
			authors: [{ id: 'charlotte-bronte', name: 'Charlotte Brontë', sort: 'Brontë, Charlotte' }],
			tags: ['Gothic'],
			formats: ['EPUB'],
			addedAt: '2026-01-01',
			firstYear: '1847',
			language: 'fin'
		}
	];

	const statuses: Record<string, ReadStatus> = {
		'jane-austen_pride-and-prejudice': { kind: 'in-progress', percent: 42 },
		'charlotte-bronte_jane-eyre': { kind: 'finished' }
	};

	const base: AutocompleteSampleData = { books, authors, statuses };
	const offline: AutocompleteSampleData = {
		books,
		authors,
		statuses,
		offline: true,
		downloadedIds: new Set(['jane-austen_pride-and-prejudice'])
	};
</script>

<EntryPage {meta}>
	<StatesGrid
		states={[
			{ name: 'Matches with keyboard selection', note: '“ja”' },
			{ name: 'Offline with progress', note: 'downloaded vs needs connection' },
			{ name: 'Tag-only match', note: '“gothic”' },
			{ name: 'No matches', note: '“xyz”' }
		]}
		wide
	>
		{#snippet children(s)}
			{#if s.name.startsWith('Matches')}
				<SearchCombobox query="ja" sampleData={base} initialOpen initialActive={2} inlinePanel />
			{:else if s.name.startsWith('Offline')}
				<SearchCombobox query="ja" sampleData={offline} initialOpen inlinePanel />
			{:else if s.name.startsWith('Tag')}
				<SearchCombobox query="gothic" sampleData={base} initialOpen inlinePanel />
			{:else}
				<SearchCombobox query="xyz" sampleData={base} initialOpen inlinePanel />
			{/if}
		{/snippet}
	</StatesGrid>
</EntryPage>
