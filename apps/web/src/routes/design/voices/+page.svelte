<script lang="ts">
	import EntryPage from '#lib/catalogue/EntryPage.svelte';
	import Voices from '#lib/components/Voices.svelte';
	import type { Voice } from '@longshelf/shared/library';
	import { meta } from './meta';

	// Real passages from the 29 approved books, as in design-mocks/in-its-time.html (public domain).
	const brawley = {
		who: 'Benjamin Brawley',
		kind: 'history',
		year: 1918,
		work: 'The Negro in Literature and Art in the United States',
		url: 'https://www.gutenberg.org/ebooks/35063',
		note: 'Quoted from the revised edition of 1921'
	} as const;
	const writers = { 'Benjamin Brawley': 'sample-brawley' };

	const woodson: Voice[] = [
		{
			who: 'Carter G. Woodson',
			kind: 'preface',
			year: 1915,
			work: 'The Education of the Negro Prior to 1861',
			url: 'https://www.gutenberg.org/ebooks/11089',
			text: [
				'About two years ago the author decided to set forth in a small volume the leading facts of the development of Negro education, thinking that he would have to deal largely with the movement since the Civil War. In looking over documents for material to furnish a background for recent achievements in this field, he discovered that he would write a much more interesting book should he confine himself to the ante-bellum period. In fact, the accounts of the successful strivings of Negroes for enlightenment under most adverse circumstances read like beautiful romances of a people in an heroic age.'
			]
		},
		{
			...brawley,
			text: [
				'Dr. Woodson is the editor of the Journal of Negro History, a quarterly magazine that began to appear in 1916, and that has already published several articles of the first order of merit. He has also written "The Education of the Negro Prior to 1861," a work in the most scientific spirit of modern historical study, to which a companion volume for the later period is expected.'
			]
		}
	];
	const thompson: Voice[] = [
		{
			who: 'Charles Thompson',
			kind: 'preface',
			year: 1874,
			work: 'Biography of a Slave',
			url: 'https://www.gutenberg.org/ebooks/9941',
			text: [
				'In publishing this book I hope to do good not only to my own race, but to all who may read it. I am not a book-maker, and make no pretensions to literary attainments; and I have made no efforts to create for myself a place in the literary, book-making ranks. I claim for my book truthfulness and honesty of purpose, and upon that basis it must succeed or fail. The Biography of a Slave is called for by a very large number of my immediate acquaintances, and, I am assured, will meet with such reception as to justify the expense I have incurred in having it printed and bound. To the members of the United Brethren Church, white as well as colored, I look for help in the sale and circulation of my work, yet I am satisfied I will receive commendable patronage from members of all Christian churches everywhere.',
				'I am indebted to William H. Rhodes, Esq., attorney at law, of Newman, Douglas County, Illinois, for his valuable assistance in the preparation of my manuscript for the printer. He has re-written the whole of it for me, and has otherwise assisted me in the matter of placing the book before the public.'
			]
		}
	];
	const horton: Voice[] = [
		{
			...brawley,
			text: [
				'Some of Horton’s friends became interested in him and desired to help him publish a volume of his poems, so that from the sale of these he might purchase his freedom and go to the new colony of Liberia.'
			]
		}
	];
</script>

<EntryPage {meta}>
	<p class="sample">Two voices: Woodson’s preface, then Brawley (first published 1915)</p>
	<Voices voices={woodson} firstYear="1915" {writers} />
	<p class="sample">A preface signed before the book appeared (Thompson, 1875)</p>
	<Voices voices={thompson} firstYear="1875" />
	<p class="sample">Looking back: Brawley on Horton (first published 1829)</p>
	<Voices voices={horton} firstYear="1829" {writers} />
	<p class="sample">No first year known: the gap is left out</p>
	<Voices voices={horton} />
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
