import { error } from '@sveltejs/kit';
import { IS_PUBLIC, library } from '#lib/library/index.ts';
import { NAMED_WRITERS } from '#lib/library/named-writers.ts';
import { writerParam } from '#lib/library/writer-address.ts';
import type { PageLoad } from './$types';

/**
 * About a public library (spec 008 FR-013, T030): only on a public library, 404 on the private
 * one. The figures are counted from the catalogue, not typed in.
 */
export const load: PageLoad = async () => {
	if (!IS_PUBLIC) error(404, 'Not found');
	const [books, writers] = await Promise.all([library.allBooks(), library.authors()]);
	const languages = new Set(books.map((b) => b.language).filter((l) => l && l !== 'und')).size;
	const named = new Set<string>(NAMED_WRITERS);
	const writerIds: Record<string, string> = Object.fromEntries(
		writers
			.filter((w) => named.has(w.author.name))
			.map((w) => [w.author.name, writerParam(w.author)])
	);
	return { books: books.length, writers: writers.length, languages, writerIds };
};
