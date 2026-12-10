import type { Book } from '@longshelf/shared/library';

/**
 * The saved file's name: "Title - Author.epub"; KEPUB keeps Kobo's ".kepub.epub". Shared by the
 * site's download links and the OPDS feed (spec 009), so both save the same name.
 */
export function downloadName(book: Book, format: string): string {
	const ext = format === 'KEPUB' ? 'kepub.epub' : format.toLowerCase();
	const author = book.authors[0]?.name;
	return `${book.title}${author ? ` - ${author}` : ''}.${ext}`;
}

/** The file route with its download name, as the site links it. */
export const fileHref = (book: Book, format: string, sha256: string) =>
	`/api/files/${sha256}?download=${encodeURIComponent(downloadName(book, format))}`;
