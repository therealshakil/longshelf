/**
 * Feed search (spec 009 FR-006, research R3): the site's own search rules (DR-0008), so the feed
 * finds what the site finds. The index is built from slim rows (titles, authors, tags) and kept
 * while this isolate lives, rebuilt when the catalogue changes. Building it costs 14–32 ms of CPU
 * once per isolate, then each search 2–5 ms (docs/PLAN.md, spike log spec 009 T001); the owner
 * accepted the occasional first search over 10 ms (2026-12-10). Answers are cached by `feed.ts`.
 */
import { createBookSearch } from '#lib/search/book-search.ts';
import { searchRows } from './queries.ts';

let built: { sha: string; search: ReturnType<typeof createBookSearch> } | null = null;

/** Every matching book id, in the site's order. */
export async function searchIds(
	db: D1Database,
	catalogueSha: string,
	query: string
): Promise<string[]> {
	if (built?.sha !== catalogueSha)
		built = { sha: catalogueSha, search: createBookSearch(await searchRows(db)) };
	return built.search(query, Infinity).items.map((i) => i.book.id);
}
