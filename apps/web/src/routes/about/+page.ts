import { error } from '@sveltejs/kit';
import { IS_PUBLIC, library } from '#lib/library/index.ts';
import type { PageLoad } from './$types';

/**
 * About a public library (spec 008 FR-013, T030): only on a public library, 404 on the private
 * one. The numbers are counted from the catalogue, not typed in.
 */
export const load: PageLoad = async () => {
	if (!IS_PUBLIC) error(404, 'Not found');
	const [books, writers] = await Promise.all([library.allBooks(), library.authors()]);
	return { books: books.length, writers: writers.length };
};
