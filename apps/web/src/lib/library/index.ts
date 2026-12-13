import type { LibrarySource } from '@longshelf/shared/library';
import { createSnapshotLibrary } from '@longshelf/shared/library/snapshot';
import { createSampleLibrary } from '@longshelf/shared/sample';
import localCalibre from 'virtual:longshelf/calibre';
import { fetchMirror, lazyLibrary } from './mirror.ts';
import { libraryInfo } from './info.ts';

/**
 * Set at build time: `mirror` for the private deployment (`pnpm run deploy`), `public` for a
 * public library (spec 008), `sample` otherwise.
 */
export const LIBRARY_MODE: 'sample' | 'mirror' | 'public' = __LIBRARY_MODE__;

/** A public library: anyone reads it, and nothing personal shows (spec 008 FR-004, FR-008). */
export const IS_PUBLIC = LIBRARY_MODE === 'public';

/** Library data comes from a mirror deployment's catalogue, private or public (spec 003). */
export const READS_MIRROR = LIBRARY_MODE === 'mirror' || LIBRARY_MODE === 'public';

/**
 * Reading places go to the mirror only on the private one (spec 004 US2). On a public library the
 * place stays in the visitor's browser and is never sent (spec 008 FR-007).
 */
export const SYNCS_PLACES = !localCalibre && LIBRARY_MODE === 'mirror';

/**
 * The one place that chooses where library data comes from (spec 002 FR-007, spec 003 FR-010):
 * a local Calibre library under `pnpm dev:calibre` (DR-0009), the mirror in a deployment, or the
 * licence-free sample library.
 */
export const library: LibrarySource = localCalibre
	? createSnapshotLibrary(localCalibre, {
			fileUrl: (b) => (b.formats.includes('EPUB') ? `/__calibre/book/${b.id}.epub` : null)
		})
	: READS_MIRROR
		? lazyLibrary(() => fetchMirror())
		: createSampleLibrary();

export { statusLabel, statusFrom } from '@longshelf/shared/library';

/** The deployed library's display name (public name on Diaspora, Longshelf on private). */
export const siteName = () => (IS_PUBLIC ? libraryInfo().name : 'Longshelf');

/** Page title joined with the deployed library's name. */
export const pageTitle = (part?: string) => (part ? `${part} · ${siteName()}` : siteName());

import type { Book, ReadStatus } from '@longshelf/shared/library';

/** Read status for a list of books, keyed by id, so tiles show it (FR-005). */
export async function statusesFor(books: Book[]): Promise<Record<string, ReadStatus>> {
	const entries = await Promise.all(
		books.map(async (b) => [b.id, await library.status(b.id)] as const)
	);
	return Object.fromEntries(entries);
}
