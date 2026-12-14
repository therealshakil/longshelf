import { error } from '@sveltejs/kit';
import { library } from '#lib/library/index.ts';
import { loadBookGenres } from '#lib/ai/genres.ts';
import { loadSuggestions } from '#lib/ai/suggestions.ts';
import { writerParam } from '#lib/library/writer-address.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const book = await library.book(params.id);
	if (!book) error(404, 'That book isn’t in this library.');
	const { ai } = await parent();
	const id = encodeURIComponent(params.id);
	const [moreLike, genres] = ai
		? await Promise.all([
				loadSuggestions(fetch, `/api/ai/more-like/${id}`),
				loadBookGenres(fetch, params.id)
			])
		: [[], (book.book.genres ?? []).map((name) => ({ name, state: 'in_calibre' as const }))];
	const [files, fileUrl] = await Promise.all([
		library.files?.(params.id) ?? [],
		library.bookFileUrl(params.id)
	]);
	// The file the reader opens, with its format and size from the catalogue when listed (spec 004).
	const path = (u: string) => new URL(u, 'https://x.invalid').pathname;
	const listed = fileUrl ? files.find((f) => path(f.url) === path(fileUrl)) : undefined;
	const file = fileUrl
		? { url: fileUrl, format: listed?.format ?? 'EPUB', size: listed?.size }
		: null;
	// In its time links a quoted writer to their page when the library has one (spec 008 A5-6).
	const writers: Record<string, string> = book.book.voices?.length
		? Object.fromEntries(
				(await library.authors()).map(({ author }) => [author.name, writerParam(author)])
			)
		: {};
	return { book, moreLike, genres, files, file, writers };
};
