/**
 * Open Library: ISBN to work, first-published year and authors (spec 006 research R3).
 * One small search request per book; the title and first author only when the ISBN misses.
 */
import { sourceFetch, type LookupCtx } from './http.ts';

export interface OlWork {
	work: string;
	firstYear?: number;
	authors: { key: string; name: string }[];
}

const FIELDS = 'key,first_publish_year,author_key,author_name';
const BASE = 'https://openlibrary.org/search.json';

interface SearchDoc {
	key?: string;
	first_publish_year?: number;
	author_key?: string[];
	author_name?: string[];
}

async function search(ctx: LookupCtx, params: Record<string, string>): Promise<OlWork | null> {
	const q = new URLSearchParams({ ...params, fields: FIELDS, limit: '1' });
	const res = await sourceFetch('openlibrary', `${BASE}?${q}`, ctx);
	if (!res.ok) return null;
	const doc = ((await res.json()) as { docs?: SearchDoc[] }).docs?.[0];
	if (!doc?.key) return null;
	const keys = doc.author_key ?? [];
	const names = doc.author_name ?? [];
	return {
		work: doc.key.replace('/works/', ''),
		firstYear: doc.first_publish_year,
		authors: keys.map((key, i) => ({ key, name: names[i] ?? '' })).filter((a) => a.name)
	};
}

export const searchByIsbn = (ctx: LookupCtx, isbn: string) => search(ctx, { isbn });

/** The title before any subtitle or bracket, as the T002 spike tested. */
export const shortTitle = (title: string) => title.split(/[:;(]/)[0].trim();

export const searchByTitle = (ctx: LookupCtx, title: string, author: string) =>
	search(ctx, { title: shortTitle(title), author });
