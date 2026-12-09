/**
 * Client-side autocomplete suggestions for writers and books (spec 012).
 * Reuses MiniSearch and `createBookSearch` (DR-0008) so autocomplete matches `/search` in ranking,
 * accent folding and typo tolerance, with zero Worker CPU and full offline support.
 */
import MiniSearch from 'minisearch';
import type { Author, Book } from '@longshelf/shared/library';
import { createBookSearch, plain } from './book-search.ts';

export const MIN_QUERY_CHARS = 2;
export const MAX_WRITERS = 3;
export const MAX_BOOKS = 5;
const MAX_QUERY_CHARS = 200;

export interface WriterEntry {
	author: Author;
	bookCount: number;
}

export interface BookSuggestion {
	book: Book;
	/** True when the book matched solely through a tag (not title or author). */
	tagOnly: boolean;
}

export interface SuggestResult {
	query: string;
	writers: WriterEntry[];
	totalWriters: number;
	books: BookSuggestion[];
	totalBooks: number;
}

type WriterDoc = { id: string; name: string; sort: string };

export function createSuggest(books: Book[], authors: WriterEntry[]) {
	const searchBooks = createBookSearch(books);
	const byAuthorId = new Map(authors.map((entry) => [entry.author.id, entry]));

	const writerIndex = new MiniSearch<WriterDoc>({
		fields: ['name', 'sort'],
		processTerm: (term) => plain(term) || null,
		searchOptions: {
			boost: { name: 2, sort: 1 },
			combineWith: 'AND',
			prefix: (term) => term.length >= MIN_QUERY_CHARS,
			fuzzy: (term) => (term.length >= 4 ? 0.2 : false)
		}
	});
	writerIndex.addAll(
		authors.map(({ author }) => ({
			id: author.id,
			name: author.name,
			sort: author.sort
		}))
	);

	return (raw: string): SuggestResult | null => {
		const query = raw.trim().slice(0, MAX_QUERY_CHARS);
		if (query.length < MIN_QUERY_CHARS) return null;

		const wanted = plain(query);
		const writerHits = writerIndex
			.search(query)
			.flatMap((r, rank) => {
				const entry = byAuthorId.get(r.id);
				if (!entry) return [];
				const exact = plain(entry.author.name) === wanted;
				return [{ entry, exact, score: r.score, rank }];
			})
			.sort(
				(a, b) =>
					Number(b.exact) - Number(a.exact) ||
					b.score - a.score ||
					b.entry.bookCount - a.entry.bookCount ||
					a.rank - b.rank
			);

		const bookRes = searchBooks(query);
		return {
			query,
			writers: writerHits.slice(0, MAX_WRITERS).map((h) => h.entry),
			totalWriters: writerHits.length,
			books: bookRes.items.slice(0, MAX_BOOKS).map(({ book, reason }) => ({
				book,
				tagOnly: reason === 'Tag matches'
			})),
			totalBooks: bookRes.total
		};
	};
}

let cached: { key: string; suggest: ReturnType<typeof createSuggest> } | null = null;

/** One suggestion index per catalogue + writer set, rebuilt only when data changes. */
export function librarySuggest(books: Book[], authors: WriterEntry[]) {
	const key = JSON.stringify([
		books.map((b) => [b.id, b.title, b.subtitle, b.authors, b.tags]),
		authors.map((a) => [
			a.author.id,
			a.author.name,
			a.author.sort,
			a.author.lifeDates,
			a.author.portrait?.url,
			a.bookCount
		])
	]);
	if (cached?.key !== key) cached = { key, suggest: createSuggest(books, authors) };
	return cached.suggest;
}
