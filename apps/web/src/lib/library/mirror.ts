/**
 * The mirror-backed library (spec 003, contracts/mirror-api.md): the whole catalogue fetched once
 * from /api/catalog, then served by the same snapshot code as local Calibre mode (DR-0009).
 */
import type { Book, BookFile, LibrarySource, SyncState } from '@longshelf/shared/library';
import { READABLE_FORMATS } from '@longshelf/shared/library';
import type { MirrorCatalog } from '@longshelf/shared/library/catalog';
import { createSnapshotLibrary } from '@longshelf/shared/library/snapshot';
import { DetailsDocumentSchema, type DetailsDocument } from '@longshelf/shared/details';

export function fileUrlFor(catalog: MirrorCatalog, bookId: string): string | null {
	const files = catalog.files[bookId] ?? [];
	for (const format of READABLE_FORMATS) {
		const file = files.find((f) => f.format === format);
		if (file) return `/api/files/${file.sha256}`;
	}
	return null;
}

/** The saved file's name: "Title - Author.epub"; KEPUB keeps Kobo's ".kepub.epub". */
export function downloadName(book: Book, format: string): string {
	const ext = format === 'KEPUB' ? 'kepub.epub' : format.toLowerCase();
	const author = book.authors[0]?.name;
	return `${book.title}${author ? ` - ${author}` : ''}.${ext}`;
}

export function filesFor(catalog: MirrorCatalog, book: Book): BookFile[] {
	return (catalog.files[book.id] ?? []).map((f) => ({
		format: f.format,
		size: f.size,
		url: `/api/files/${f.sha256}?download=${encodeURIComponent(downloadName(book, f.format))}`
	}));
}

export function mirrorLibrary(
	catalog: MirrorCatalog,
	sync: SyncState,
	details?: DetailsDocument
): LibrarySource {
	const source = createSnapshotLibrary(catalog, {
		fileUrl: (b) => fileUrlFor(catalog, b.id),
		details
	});
	return {
		...source,
		syncStatus: async () => sync,
		files: async (bookId) => {
			const page = await source.book(bookId);
			return page ? filesFor(catalog, page.book) : [];
		}
	};
}

/** Thrown when Cloudflare Access sent us to sign in instead of answering. */
export class SignInNeeded extends Error {}

/**
 * Author details and first-published years (spec 006). Missing, unreachable or malformed
 * means no details and no message: the pages look as they did before.
 */
export async function fetchDetails(f: typeof fetch = fetch): Promise<DetailsDocument | undefined> {
	try {
		const res = await f('/api/details', { redirect: 'manual' });
		if (!res.ok) return undefined;
		const parsed = DetailsDocumentSchema.safeParse(await res.json());
		return parsed.success ? parsed.data : undefined;
	} catch {
		return undefined;
	}
}

export async function fetchMirror(f: typeof fetch = fetch): Promise<LibrarySource> {
	const detailsReady = fetchDetails(f);
	const res = await f('/api/catalog', { redirect: 'manual' });
	if (
		res.type === 'opaqueredirect' ||
		(res.status >= 300 && res.status < 400) ||
		res.status === 403
	)
		throw new SignInNeeded('Sign in again to see your library.');
	if (res.status === 404)
		return mirrorLibrary(
			{ version: 1, readAt: new Date(0).toISOString(), books: [], news: [], files: {} },
			{ state: 'attention' }
		);
	if (!res.ok) throw new Error(`The library could not be loaded (${res.status}).`);
	const catalog = (await res.json()) as MirrorCatalog;
	// The service worker marks a cached copy (spec 003 US4): offline, or signed out.
	const source = res.headers.get('x-longshelf-source');
	const sync: SyncState =
		source === 'sign-in'
			? { state: 'attention', reason: 'sign-in', lastSync: catalog.readAt }
			: source === 'offline'
				? { state: 'offline', lastSync: catalog.readAt }
				: { state: 'up-to-date', lastSync: catalog.readAt };
	return mirrorLibrary(catalog, sync, await detailsReady);
}

/** A LibrarySource whose methods wait for the real one, so importers need no changes. */
export function lazyLibrary(load: () => Promise<LibrarySource>): LibrarySource {
	let ready: Promise<LibrarySource> | null = null;
	const get = () => {
		ready ??= load().catch((err) => {
			ready = null; // try again on the next call
			throw err;
		});
		return ready;
	};
	return new Proxy({} as LibrarySource, {
		get:
			(_, name: string) =>
			async (...args: unknown[]) => {
				const source = await get();
				return (source[name as keyof LibrarySource] as (...a: unknown[]) => unknown)(...args);
			}
	});
}
