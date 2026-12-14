/**
 * A writer's address in links (spec 016 R3). On a public library it's their name; the few that
 * differ (two writers with one name) come from the page's meta tag. The private library keeps
 * Calibre's number, as before.
 */
import { IS_PUBLIC } from './index.ts';
import { libraryInfo } from './info.ts';
import { writerSlug } from './writer-slug.ts';

export const writerParam = (a: { id: string; name: string }): string =>
	IS_PUBLIC ? (libraryInfo().addresses?.[a.id] ?? writerSlug(a)) : a.id;
