<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import WriterMore from '#lib/components/WriterMore.svelte';
	import type { Author, ReadStatus } from '@longshelf/shared/library';
	import { meta } from './meta';

	// Shaped like the public library's details for Zora Neale Hurston (design-mocks/showcase.html
	// part 2): public facts, dates as Wikidata gives them, articles where the works have one.
	const wiki = (title: string) => `https://en.wikipedia.org/wiki/${title}`;
	const hurston: Author = {
		id: 'sample-hurston',
		name: 'Zora Neale Hurston',
		sort: 'Hurston, Zora Neale',
		bibliography: [
			{ title: 'Jonah’s Gourd Vine', year: '1934', href: wiki('Jonah%27s_Gourd_Vine') },
			{ title: 'Mules and Men', year: '1935', href: wiki('Mules_and_Men') },
			{ title: 'Their Eyes Were Watching God', year: '1937', ownedBookId: 'eyes' },
			{
				title: 'Moses, Man of the Mountain',
				year: '1939',
				href: wiki('Moses,_Man_of_the_Mountain')
			},
			{ title: 'Dust Tracks on a Road', year: '1942', href: wiki('Dust_Tracks_on_a_Road') },
			{ title: 'Seraph on the Suwanee', year: '1948' }
		],
		places: [
			{ year: '1891', label: 'Born', place: 'Notasulga' },
			{ label: 'Studied', place: 'Howard University' },
			{ year: '1928', label: 'Studied', place: 'Barnard College' },
			{ year: '1960', label: 'Died', place: 'Fort Pierce' }
		],
		related: [
			{ name: 'Langston Hughes', authorId: 'sample-hughes', note: 'Wrote Mule Bone with Hurston' },
			{ name: 'Wallace Thurman', authorId: 'sample-thurman', note: 'Harlem Renaissance' },
			{
				name: 'Toni Morrison',
				href: wiki('Toni_Morrison'),
				note: 'Influenced by Hurston'
			}
		],
		links: [
			{ label: 'Wikipedia', href: wiki('Zora_Neale_Hurston') },
			{ label: 'Project Gutenberg', href: 'https://www.gutenberg.org/ebooks/author/6368' },
			{ label: 'Open Library', href: 'https://openlibrary.org/authors/OL41166A' },
			{
				label: 'Library of Congress',
				href: 'https://id.loc.gov/authorities/names/n79086453.html'
			},
			{ label: 'VIAF', href: 'https://viaf.org/viaf/62824341' },
			{ label: 'Wikidata', href: 'https://www.wikidata.org/wiki/Q220480' }
		]
	};

	// Shaped like a private library's spec 007 details (design-mocks/showcase.html part 2b, SC-013):
	// works with no articles and no places or related writers, so those parts are left out.
	const austen: Author = {
		id: 'sample-austen',
		name: 'Jane Austen',
		sort: 'Austen, Jane',
		bibliography: [
			{ title: 'Sense and Sensibility', year: '1811', ownedBookId: 'sense' },
			{ title: 'Pride and Prejudice', year: '1813', ownedBookId: 'pride' },
			{ title: 'Mansfield Park', year: '1814' },
			{ title: 'Persuasion', year: '1817', ownedBookId: 'persuasion' }
		],
		links: [
			{ label: 'Wikipedia', href: wiki('Jane_Austen') },
			{ label: 'Wikidata', href: 'https://www.wikidata.org/wiki/Q36322' }
		]
	};
	const status = (s: ReadStatus) => ({ status: s });
	const austenOwned = new Map([
		['sense', status({ kind: 'unread' })],
		['pride', status({ kind: 'finished' })],
		['persuasion', status({ kind: 'in-progress', percent: 40 })]
	]);
</script>

<EntryPage {meta}>
	<p class="sample">Public library: Hurston, with everything found</p>
	<WriterMore author={hurston} owned={new Map([['eyes', status({ kind: 'unread' })]])} />
	<p class="sample">Private library: Austen, with only the short details</p>
	<WriterMore author={austen} owned={austenOwned} />
</EntryPage>

<style>
	.sample {
		margin-top: 2.5rem;
		font-size: var(--r-text-sm);
		font-weight: var(--r-weight-strong);
		color: var(--r-text-muted);
	}
	.sample:first-child {
		margin-top: 0;
	}
</style>
