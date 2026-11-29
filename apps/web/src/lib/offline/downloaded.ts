/**
 * The Downloaded tab's list (spec 006 US1, data-model.md "Downloaded list item"): this device's
 * downloads joined to the library, most recently read first, then never-read downloads, newest
 * first. A download whose book left the library keeps the title it was saved with.
 */
import type { Book } from '@longshelf/shared/library';
import type { DownloadEntry } from './downloads.ts';

export interface DownloadedItem {
	entry: DownloadEntry;
	book: Book;
	/** Latest time the book was read on any device, or null. */
	lastReadAt: string | null;
}

/** A stand-in book for a download the library no longer lists. */
function orphan(entry: DownloadEntry): Book {
	return {
		id: entry.bookId,
		title: entry.title,
		authors: [],
		formats: [entry.format]
	} as unknown as Book;
}

export function downloadedItems(
	entries: DownloadEntry[],
	books: ReadonlyMap<string, Book>,
	lastRead: ReadonlyMap<string, string | null>
): { items: DownloadedItem[]; count: number; totalSize: number } {
	// One item per book: if a book somehow has two files, the newest wins.
	const byBook = new Map<string, DownloadEntry>();
	for (const e of entries) {
		const had = byBook.get(e.bookId);
		if (!had || e.savedAt > had.savedAt) byBook.set(e.bookId, e);
	}
	const items = [...byBook.values()].map((entry) => ({
		entry,
		book: books.get(entry.bookId) ?? orphan(entry),
		lastReadAt: lastRead.get(entry.bookId) ?? null
	}));
	items.sort((a, b) => {
		if (a.lastReadAt && b.lastReadAt) return b.lastReadAt.localeCompare(a.lastReadAt);
		if (a.lastReadAt) return -1;
		if (b.lastReadAt) return 1;
		return b.entry.savedAt.localeCompare(a.entry.savedAt);
	});
	return {
		items,
		count: items.length,
		totalSize: items.reduce((n, i) => n + i.entry.size, 0)
	};
}
