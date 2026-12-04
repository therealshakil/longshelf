/**
 * Wikidata: Open Library author ID to the author's entry (spec 007 research R4). One SPARQL
 * query per batch of up to 25 IDs on P648, asking only for the fields the page shows, so
 * parsing stays inside the Free plan's CPU. IDs with no P648 fall back to the Open Library
 * author record's `remote_ids.wikidata` (owner, 2026-11-28).
 */
import { sourceFetch, type LookupCtx } from './http.ts';

/** A work, with its English Wikipedia article where it has one (spec 008 FR-042). */
export type WdWork = { title: string; year?: string; href?: string };

/** Ids for the Read more links (spec 008 FR-043), where Wikidata holds them. */
export interface WriterIds {
	loc?: string;
	gutenberg?: string;
	snac?: string;
	viaf?: string;
	/** Open Library author id (P648), e.g. "OL21594A". */
	openlibrary?: string;
}

export interface WdAuthor {
	item: string;
	birth?: number;
	death?: number;
	description?: string;
	/** English Wikipedia article title, e.g. "Jane_Austen". */
	article?: string;
	works: WdWork[];
	ids: WriterIds;
}

export const SPARQL_BATCH = 25;
const ENDPOINT = 'https://query.wikidata.org/sparql';
const ENTITY = 'http://www.wikidata.org/entity/';
const ARTICLE = 'https://en.wikipedia.org/wiki/';
const ENWIKI = '<https://en.wikipedia.org/>';

/** Values are checked before they reach the query, so it holds IDs and nothing else. */
const OLID = /^OL\d+A$/;
const QID = /^Q\d+$/;

export const wikipediaUrl = (article: string) => `${ARTICLE}${encodeURIComponent(article)}`;

/**
 * Read more, in FR-043's order: Wikipedia, Project Gutenberg, Open Library, Library of Congress,
 * SNAC, VIAF. Wikidata comes last; the page credits it under the bio instead of listing it.
 * One helper for both libraries' runs, so their pages link out the same way (FR-039).
 */
export function writerLinks(w: { item: string; article?: string; ids: WriterIds }) {
	const { gutenberg, openlibrary, loc, snac, viaf } = w.ids;
	const at = (label: string, href: string | false | undefined) => (href ? [{ label, href }] : []);
	const id = encodeURIComponent;
	return [
		...at('Wikipedia', w.article && wikipediaUrl(w.article)),
		...at(
			'Project Gutenberg',
			gutenberg && `https://www.gutenberg.org/ebooks/author/${id(gutenberg)}`
		),
		...at(
			'Open Library',
			openlibrary && OLID.test(openlibrary) && `https://openlibrary.org/authors/${openlibrary}`
		),
		...at('Library of Congress', loc && `https://id.loc.gov/authorities/names/${id(loc)}.html`),
		...at('SNAC', snac && `https://snaccooperative.org/ark:/99166/${id(snac)}`),
		...at('VIAF', viaf && `https://viaf.org/viaf/${id(viaf)}`),
		{ label: 'Wikidata', href: `https://www.wikidata.org/wiki/${w.item}` }
	];
}

export function sparql(values: string): string {
	return `SELECT ?olid ?item (MIN(?b) AS ?birth) (MIN(?d) AS ?death) (SAMPLE(?ds) AS ?desc) (SAMPLE(?a) AS ?article) (SAMPLE(?lc) AS ?loc) (SAMPLE(?gb) AS ?gutenberg) (SAMPLE(?sn) AS ?snac) (SAMPLE(?vf) AS ?viaf) ?work (SAMPLE(?wl) AS ?workLabel) (MIN(?p) AS ?pub) (SAMPLE(?wa) AS ?workArticle) WHERE {
${values}
OPTIONAL { ?item wdt:P569 ?b }
OPTIONAL { ?item wdt:P570 ?d }
OPTIONAL { ?item schema:description ?ds FILTER(LANG(?ds) = "en") }
OPTIONAL { ?a schema:about ?item ; schema:isPartOf ${ENWIKI} }
OPTIONAL { ?item wdt:P244 ?lc }
OPTIONAL { ?item wdt:P1938 ?gb }
OPTIONAL { ?item wdt:P3430 ?sn }
OPTIONAL { ?item wdt:P214 ?vf }
OPTIONAL { ?item wdt:P800 ?work . OPTIONAL { ?work rdfs:label ?wl FILTER(LANG(?wl) = "en") } OPTIONAL { ?work wdt:P577 ?p } OPTIONAL { ?wa schema:about ?work ; schema:isPartOf ${ENWIKI} } }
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
	const items = new Map<string, WdAuthor & { key: string; pubs: Map<string, Pub> }>();
	for (const b of bindings) {
		const item = b.item?.value.replace(ENTITY, '');
		if (!item) continue;
		const key = b.olid?.value ?? item;
		const id = `${key} ${item}`;
		let a = items.get(id);
		if (!a) {
			a = {
				key,
				item,
				birth: yearOf(b.birth?.value),
				death: yearOf(b.death?.value),
				description: b.desc?.value,
				article: articleTitle(b.article?.value),
				works: [],
				ids: {},
				pubs: new Map()
			};
			// The Open Library id the writer was found by is their author page (FR-043).
			if (b.olid?.value && OLID.test(b.olid.value)) a.ids.openlibrary = b.olid.value;
			items.set(id, a);
		}
		for (const k of ['loc', 'gutenberg', 'snac', 'viaf'] as const) a.ids[k] ??= b[k]?.value;
		const title = b.workLabel?.value;
		if (title && !a.pubs.has(title))
			a.pubs.set(title, {
				year: yearOf(b.pub?.value),
				article: articleTitle(b.workArticle?.value)
			});
	}
	const out = new Map<string, WdAuthor[]>();
	for (const { key, pubs, ...a } of items.values()) {
		a.works = orderWorks(pubs, a.birth, a.death);
		out.set(key, [...(out.get(key) ?? []), a]);
	}
	return out;
}

type Pub = { year?: number; article?: string };

/** Oldest first; a year that looks like an edition's is left off (DR-0005). */
function orderWorks(pubs: Map<string, Pub>, birth?: number, death?: number): WdWork[] {
	return [...pubs]
		.sort(([, x], [, y]) => (x.year ?? Infinity) - (y.year ?? Infinity))
		.map(([title, { year, article }]) => ({
			title,
			...(year !== undefined && plausibleYear(year, birth, death) ? { year: showYear(year) } : {}),
			...(article ? { href: wikipediaUrl(article) } : {})
		}));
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
		for (const [item, authors] of await query(ctx, byItems([...viaOl.keys()]))) {
			const olid = viaOl.get(item)!;
			for (const a of authors) a.ids.openlibrary ??= olid;
			found.set(olid, authors);
		}
	}
	return found;
}

/*
 * Spec 008 amendment 2 (A2-4): one writer by Wikidata item, for the public library's reviewed
 * list. Two queries: the writer's facts and works, then related writers. Each block of the facts
 * query is its own UNION branch, so rows never multiply across properties.
 */

export interface WdPlace {
	year?: number;
	label: 'Born' | 'Studied' | 'Lived' | 'Died';
	place: string;
}

export interface WdWriter {
	item: string;
	birth?: number;
	death?: number;
	description?: string;
	article?: string;
	places: WdPlace[];
	works: WdWork[];
	ids: WriterIds;
}

export interface WdRelated {
	item: string;
	name: string;
	article?: string;
	/**
	 * How they're tied (amendment 3, FR-034, owner: "age isn't the important factor"): wrote a
	 * work together, taught or studied with them, influence either way, or only a shared movement.
	 */
	how: 'coauthor' | 'teacher' | 'student' | 'influencedBy' | 'influenced' | 'movement';
	movement?: string;
	/** For a co-author: the work they wrote together. */
	work?: string;
}

/** Direct ties come before a shared movement, whatever the source's order. */
export const isDirectTie = (r: Pick<WdRelated, 'how'>) => r.how !== 'movement';

/** Works per writer kept from the query: notable works first, then dated works by them. */
export const WORKS_LIMIT = 60;
export const RELATED_LIMIT = 30;
const PLACES_LIMIT = 6;

const checkedItem = (qid: string) => {
	if (!QID.test(qid)) throw new Error(`not a Wikidata item: ${qid}`);
	return `wd:${qid}`;
};

export function factsQuery(qid: string): string {
	const item = checkedItem(qid);
	return `SELECT ?kind ?v ?vLabel ?when ?a WHERE {
{ ${item} wdt:P569 ?when . BIND("birth" AS ?kind) }
UNION { ${item} wdt:P570 ?when . BIND("death" AS ?kind) }
UNION { ${item} wdt:P19 ?v . BIND("Born" AS ?kind) }
UNION { ${item} wdt:P20 ?v . BIND("Died" AS ?kind) }
UNION { ${item} p:P69 ?s . ?s ps:P69 ?v . OPTIONAL { ?s pq:P582 ?e } OPTIONAL { ?s pq:P580 ?b } BIND(COALESCE(?e, ?b) AS ?when) BIND("Studied" AS ?kind) }
UNION { ${item} p:P551 ?s . ?s ps:P551 ?v . OPTIONAL { ?s pq:P580 ?when } BIND("Lived" AS ?kind) }
UNION { ${item} wdt:P244 ?v . BIND("loc" AS ?kind) }
UNION { ${item} wdt:P1938 ?v . BIND("gutenberg" AS ?kind) }
UNION { ${item} wdt:P3430 ?v . BIND("snac" AS ?kind) }
UNION { ${item} wdt:P214 ?v . BIND("viaf" AS ?kind) }
UNION { ${item} wdt:P648 ?v . FILTER(REGEX(?v, "^OL[0-9]+A$")) BIND("openlibrary" AS ?kind) }
UNION { ?v schema:about ${item} ; schema:isPartOf <https://en.wikipedia.org/> . BIND("article" AS ?kind) }
UNION { ${item} schema:description ?v FILTER(LANG(?v) = "en") BIND("desc" AS ?kind) }
UNION { ${item} wdt:P800 ?v . FILTER NOT EXISTS { ?v wdt:P31 wd:Q133492 } OPTIONAL { ?v wdt:P577 ?when } OPTIONAL { ?a schema:about ?v ; schema:isPartOf ${ENWIKI} } BIND("notable" AS ?kind) }
UNION { { SELECT ?v (MIN(?pd) AS ?when) WHERE { ?v wdt:P50 ${item} . ?v wdt:P577 ?pd . FILTER NOT EXISTS { ?v wdt:P629 [] } FILTER NOT EXISTS { ?v wdt:P31 wd:Q13442814 } FILTER NOT EXISTS { ?v wdt:P31 wd:Q133492 } } GROUP BY ?v LIMIT ${WORKS_LIMIT} } OPTIONAL { ?a schema:about ?v ; schema:isPartOf ${ENWIKI} } BIND("work" AS ?kind) }
SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
}

/** Related writers, those in the library first (`inLibrary` holds their items). */
export function relatedQuery(qid: string, inLibrary: Iterable<string>): string {
	const item = checkedItem(qid);
	const lib = [...inLibrary].filter((q) => QID.test(q) && q !== qid).map((q) => `wd:${q}`);
	const inLib = lib.length
		? `BIND(?other IN (${lib.join(', ')}) AS ?inLib)`
		: 'BIND(false AS ?inLib)';
	// The optimizer hint keeps the written order: start from the writer, never from all humans.
	return `SELECT ?other ?otherLabel ?article ?how ?mLabel ?wLabel ?inLib WHERE {
hint:Query hint:optimizer "None" .
{ ${item} wdt:P135 ?m . ?other wdt:P135 ?m . BIND("movement" AS ?how) }
UNION { ?w wdt:P50 ${item} . ?w wdt:P50 ?other . BIND("coauthor" AS ?how) }
UNION { ${item} wdt:P1066 ?other . BIND("teacher" AS ?how) }
UNION { ?other wdt:P802 ${item} . BIND("teacher" AS ?how) }
UNION { ?other wdt:P1066 ${item} . BIND("student" AS ?how) }
UNION { ${item} wdt:P802 ?other . BIND("student" AS ?how) }
UNION { ${item} wdt:P737 ?other . BIND("influencedBy" AS ?how) }
UNION { ?other wdt:P737 ${item} . BIND("influenced" AS ?how) }
FILTER(?other != ${item})
?other wdt:P31 wd:Q5 .
OPTIONAL { ?article schema:about ?other ; schema:isPartOf <https://en.wikipedia.org/> }
${inLib}
SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} ORDER BY (?how = "movement") DESC(?inLib) ?how ?otherLabel LIMIT ${RELATED_LIMIT}`;
}

const articleTitle = (url: string | undefined) =>
	url?.startsWith(ARTICLE) ? decodeURIComponent(url.slice(ARTICLE.length)) : undefined;

/** A label Wikidata fell back to the item id for: no English name. */
const unnamed = (label: string | undefined) => !label || QID.test(label);

export function parseFacts(qid: string, bindings: Binding[]): WdWriter {
	const w: WdWriter = { item: qid, places: [], works: [], ids: {} };
	const notable = new Map<string, Pub>();
	const dated = new Map<string, Pub>();
	const seenPlace = new Set<string>();
	for (const b of bindings) {
		const kind = b.kind?.value;
		const v = b.v?.value;
		const label = b.vLabel?.value;
		const when = yearOf(b.when?.value);
		if (kind === 'birth') w.birth ??= when;
		else if (kind === 'death') w.death ??= when;
		else if (kind === 'desc') w.description ??= v;
		else if (kind === 'article') w.article ??= articleTitle(v);
		else if (
			kind === 'loc' ||
			kind === 'gutenberg' ||
			kind === 'snac' ||
			kind === 'viaf' ||
			kind === 'openlibrary'
		)
			w.ids[kind] ??= v;
		else if (kind === 'Born' || kind === 'Died' || kind === 'Studied' || kind === 'Lived') {
			if (unnamed(label) || seenPlace.has(`${kind} ${label}`)) continue;
			seenPlace.add(`${kind} ${label}`);
			w.places.push({ label: kind, place: label!, year: when });
		} else if ((kind === 'notable' || kind === 'work') && !unnamed(label)) {
			const into = kind === 'notable' ? notable : dated;
			const prev = into.get(label!);
			const year = prev?.year === undefined ? when : Math.min(prev.year, when ?? prev.year);
			into.set(label!, { year, article: prev?.article ?? articleTitle(b.a?.value) });
		}
	}
	for (const p of w.places) {
		if (p.label === 'Born') p.year ??= w.birth;
		if (p.label === 'Died') p.year ??= w.death;
	}
	// Birth and death places always stay, first and last; studies come before homes, each by
	// year with undated ones after, and the rest fill what's left.
	const stage = { Born: 0, Studied: 1, Lived: 2, Died: 3 };
	const at = (p: WdPlace) => stage[p.label] * 1e5 + (p.year ?? 9e4);
	const ends = w.places.filter((p) => p.label === 'Born' || p.label === 'Died');
	const middle = w.places
		.filter((p) => p.label === 'Studied' || p.label === 'Lived')
		.sort((a, b) => at(a) - at(b))
		.slice(0, Math.max(0, PLACES_LIMIT - ends.length));
	w.places = [...ends, ...middle].sort((a, b) => at(a) - at(b));
	for (const [title, pub] of dated) if (!notable.has(title)) notable.set(title, pub);
	w.works = orderWorks(notable, w.birth, w.death);
	return w;
}

export function parseRelated(bindings: Binding[]): WdRelated[] {
	const out = new Map<string, WdRelated>();
	for (const b of bindings) {
		const item = b.other?.value.replace(ENTITY, '');
		const name = b.otherLabel?.value;
		const how = b.how?.value as WdRelated['how'] | undefined;
		if (!item || !how || unnamed(name) || out.has(item)) continue;
		out.set(item, {
			item,
			name: name!,
			article: articleTitle(b.article?.value),
			how,
			movement: how === 'movement' ? b.mLabel?.value : undefined,
			work: how === 'coauthor' && !unnamed(b.wLabel?.value) ? b.wLabel?.value : undefined
		});
	}
	return [...out.values()];
}

async function select(ctx: LookupCtx, sparqlText: string): Promise<Binding[]> {
	const url = `${ENDPOINT}?${new URLSearchParams({ query: sparqlText })}`;
	const res = await sourceFetch('wikidata', url, ctx, 'application/sparql-results+json');
	if (!res.ok) throw new Error(`Wikidata answered ${res.status}`);
	return ((await res.json()) as { results: { bindings: Binding[] } }).results.bindings;
}

export async function factsByItem(ctx: LookupCtx, qid: string): Promise<WdWriter> {
	return parseFacts(qid, await select(ctx, factsQuery(qid)));
}

export async function relatedByItem(
	ctx: LookupCtx,
	qid: string,
	inLibrary: Iterable<string>
): Promise<WdRelated[]> {
	return parseRelated(await select(ctx, relatedQuery(qid, inLibrary)));
}
