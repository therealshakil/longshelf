import { error } from '@sveltejs/kit';
import { IS_PUBLIC, library } from '#lib/library/index.ts';
import type { PageLoad } from './$types';

/**
 * The writers the About copy names, as Calibre spells them. Their pages are found by name when the
 * page loads, not by Calibre's author number, so merging or re-adding an author in Calibre can't
 * quietly point a link at the wrong writer. A name not found shows as plain text.
 */
const NAMED_WRITERS = [
	'Phillis Wheatley',
	'Frederick Douglass',
	'W. E. B. Du Bois',
	'Alexander Pushkin',
	'Alexandre Dumas (père)',
	'Machado de Assis',
	'Sol Plaatje'
] as const;

/**
 * About a public library (spec 008 FR-013, T030): only on a public library, 404 on the private
 * one. The figures are counted from the catalogue, not typed in.
 */
export const load: PageLoad = async () => {
	if (!IS_PUBLIC) error(404, 'Not found');
	const [books, writers] = await Promise.all([library.allBooks(), library.authors()]);
	const languages = new Set(books.map((b) => b.language).filter((l) => l && l !== 'und')).size;
	const finnish = books.filter((b) => b.language === 'fi' || b.language === 'fin').length;
	const named = new Set<string>(NAMED_WRITERS);
	const writerIds: Record<string, string> = Object.fromEntries(
		writers.filter((w) => named.has(w.author.name)).map((w) => [w.author.name, w.author.id])
	);
	return { books: books.length, writers: writers.length, languages, finnish, writerIds };
};
