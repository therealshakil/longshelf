/**
 * Wikidata: Open Library author ID to the author's entry (spec 007 research R4). One SPARQL
 * query per batch of up to 25 IDs on P648, asking only for the fields the page shows, so
 * parsing stays inside the Free plan's CPU. IDs with no P648 fall back to the Open Library
 * author record's `remote_ids.wikidata` (owner, 2026-11-28).
 */
import { sourceFetch, type LookupCtx } from './http.ts';

export interface WdAuthor {
	item: string;
	birth?: number;
	death?: number;
	description?: string;
	/** English Wikipedia article title, e.g. "Jane_Austen". */
	article?: string;
	works: { title: string; year?: string }[];
}

export const SPARQL_BATCH = 25;
const ENDPOINT = 'https://query.wikidata.org/sparql';
const ENTITY = 'http://www.wikidata.org/entity/';
const ARTICLE = 'https://en.wikipedia.org/wiki/';

/** Values are checked before they reach the query, so it holds IDs and nothing else. */
const OLID = /^OL\d+A$/;
const QID = /^Q\d+$/;

export function sparql(values: string): string {
	return `SELECT ?olid ?item (MIN(?b) AS ?birth) (MIN(?d) AS ?death) (SAMPLE(?ds) AS ?desc) (SAMPLE(?a) AS ?article) ?work (SAMPLE(?wl) AS ?workLabel) (MIN(?p) AS ?pub) WHERE {
${values}
OPTIONAL { ?item wdt:P569 ?b }
OPTIONAL { ?item wdt:P570 ?d }
OPTIONAL { ?item schema:description ?ds FILTER(LANG(?ds) = "en") }
OPTIONAL { ?a schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
OPTIONAL { ?item wdt:P800 ?work . OPTIONAL { ?work rdfs:label ?wl FILTER(LANG(?wl) = "en") } OPTIONAL { ?work wdt:P577 ?p } }
} GROUP BY ?olid ?item ?work`;
}

const byOlids = (ids: string[]) =>
	`VALUES ?olid { ${ids.map((id) => `"${id}"`).join(' ')} } ?item wdt:P648 ?olid .`;
const byItems = (items: string[]) => `VALUES ?item { ${items.map((q) => `wd:${q}`).join(' ')} }`;

type Binding = Record<string, { value: string } | undefined>;

/** "1775-12-16T00:00:00Z" → 1775; "-0500-01-01T00:00:00Z" → -500. */
export function yearOf(date: string | undefined): number | undefined {
	const m = date?.match(/^(-?)(\d+)-/);
	return m ? Number(m[2]) * (m[1] ? -1 : 1) : undefined;
}

const showYear = (y: number) => (y < 0 ? `${-y} BC` : String(y));

/** DR-0005: a year under 12 after birth, or over 100 after death, is likely an edition's. */
export function plausibleYear(year: number, birth?: number, death?: number): boolean {
	if (birth !== undefined && year < birth + 12) return false;
	if (death !== undefined && year > death + 100) return false;
	return true;
}

/** Groups the query's rows into authors, keyed by the Open Library ID or the item. */
export function parseAuthors(bindings: Binding[]): Map<string, WdAuthor[]> {
	const items = new Map<
		string,
		WdAuthor & { key: string; pubs: Map<string, number | undefined> }
	>();
	for (const b of bindings) {
		const item = b.item?.value.replace(ENTITY, '');
		if (!item) continue;
		const key = b.olid?.value ?? item;
		const id = `${key} ${item}`;
		let a = items.get(id);
		if (!a) {
			const article = b.article?.value;
			a = {
				key,
				item,
				birth: yearOf(b.birth?.value),
				death: yearOf(b.death?.value),
				description: b.desc?.value,
				article: article?.startsWith(ARTICLE)
					? decodeURIComponent(article.slice(ARTICLE.length))
					: undefined,
				works: [],
				pubs: new Map()
			};
			items.set(id, a);
		}
		const title = b.workLabel?.value;
		if (title && !a.pubs.has(title)) a.pubs.set(title, yearOf(b.pub?.value));
	}
	const out = new Map<string, WdAuthor[]>();
	for (const { key, pubs, ...a } of items.values()) {
		a.works = [...pubs]
			.sort(([, x], [, y]) => (x ?? Infinity) - (y ?? Infinity))
			.map(([title, year]) =>
				year !== undefined && plausibleYear(year, a.birth, a.death)
					? { title, year: showYear(year) }
					: { title }
			);
		out.set(key, [...(out.get(key) ?? []), a]);
	}
	return out;
}

/** "1775–1817 · Author, novelist, writer", the shape the sample authors use. */
export function lifeDates(
	a: Pick<WdAuthor, 'birth' | 'death' | 'description'>
): string | undefined {
	const dates =
		a.birth !== undefined && a.death !== undefined
			? `${showYear(a.birth)}–${showYear(a.death)}`
			: a.birth !== undefined
				? `Born ${showYear(a.birth)}`
				: a.death !== undefined
					? `Died ${showYear(a.death)}`
					: undefined;
	const raw = a.description?.replace(/\s*\([^)]*\)\s*$/, '').trim();
	const description = raw ? raw[0].toUpperCase() + raw.slice(1) : undefined;
	return [dates, description].filter(Boolean).join(' · ') || undefined;
}

async function query(ctx: LookupCtx, values: string): Promise<Map<string, WdAuthor[]>> {
	const url = `${ENDPOINT}?${new URLSearchParams({ query: sparql(values) })}`;
	const res = await sourceFetch('wikidata', url, ctx, 'application/sparql-results+json');
	if (!res.ok) throw new Error(`Wikidata answered ${res.status}`);
	const json = (await res.json()) as { results: { bindings: Binding[] } };
	return parseAuthors(json.results.bindings);
}

/**
 * The Wikidata entries for up to 25 Open Library author IDs. An ID can lead to several items;
 * the caller treats that as a conflict.
 */
export async function byOpenLibraryIds(
	ctx: LookupCtx,
	ids: string[]
): Promise<Map<string, WdAuthor[]>> {
	const valid = [...new Set(ids)].filter((id) => OLID.test(id)).slice(0, SPARQL_BATCH);
	if (!valid.length) return new Map();
	const found = await query(ctx, byOlids(valid));
	const viaOl = new Map<string, string>();
	for (const id of valid.filter((id) => !found.has(id))) {
		const res = await sourceFetch('openlibrary', `https://openlibrary.org/authors/${id}.json`, ctx);
		if (!res.ok) continue;
		const q = ((await res.json()) as { remote_ids?: { wikidata?: string } }).remote_ids?.wikidata;
		if (q && QID.test(q)) viaOl.set(q, id);
	}
	if (viaOl.size) {
		for (const [item, authors] of await query(ctx, byItems([...viaOl.keys()])))
			found.set(viaOl.get(item)!, authors);
	}
	return found;
}
