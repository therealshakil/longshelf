<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import WriterMore from '#lib/components/WriterMore.svelte';
	import type { Author } from '@longshelf/shared/library';
	import { meta } from './meta';

	// Shaped like the public library's details for Zora Neale Hurston (design-mocks/showcase.html
	// part 2): public facts, dates as Wikidata gives them, reasons as the lookups work them out.
	const author: Author = {
		id: 'sample-hurston',
		name: 'Zora Neale Hurston',
		sort: 'Hurston, Zora Neale',
		bibliography: [
			{ title: 'Their Eyes Were Watching God', year: '1937', ownedBookId: 'here' },
			{ title: 'Jonah’s Gourd Vine', year: '1934', reason: 'Free in the US by 2030' },
			{ title: 'Mules and Men', year: '1935', reason: 'A scan, waiting to be made readable' },
			{ title: 'Moses, Man of the Mountain', year: '1939', reason: 'Free in the US by 2035' },
			{ title: 'Dust Tracks on a Road', year: '1942', reason: 'Free in the US by 2038' },
			{ title: 'Seraph on the Suwanee', year: '1948', reason: 'Free in the US by 2044' },
			{ title: 'Spunk', year: '1985', reason: 'Still in copyright' }
		],
		places: [
			{ year: '1891', label: 'Born', place: 'Notasulga' },
			{ label: 'Studied', place: 'Howard University' },
			{ year: '1928', label: 'Studied', place: 'Barnard College' },
			{ year: '1960', label: 'Died', place: 'Fort Pierce' }
		],
		related: [
			{ name: 'Langston Hughes', authorId: 'sample-hughes', note: 'Harlem Renaissance' },
			{ name: 'Wallace Thurman', authorId: 'sample-thurman', note: 'Harlem Renaissance' },
			{ name: 'Nella Larsen', authorId: 'sample-larsen', note: 'Harlem Renaissance' },
			{
				name: 'Toni Morrison',
				href: 'https://en.wikipedia.org/wiki/Toni_Morrison',
				note: 'Influenced by Hurston'
			},
			{
				name: 'Franz Boas',
				href: 'https://en.wikipedia.org/wiki/Franz_Boas',
				note: 'An influence on Hurston'
			}
		],
		links: [
			{ label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Zora_Neale_Hurston' },
			{
				label: 'Library of Congress',
				href: 'https://id.loc.gov/authorities/names/n79086453.html'
			},
			{ label: 'Wikidata', href: 'https://www.wikidata.org/wiki/Q220480' },
			{ label: 'Project Gutenberg', href: 'https://www.gutenberg.org/ebooks/author/6368' }
		]
	};
</script>

<EntryPage {meta}>
	<WriterMore {author} />
</EntryPage>
