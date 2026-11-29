/**
 * Pairs a Calibre author with an Open Library author on the same work (spec 007 FR-004,
 * research R9). Only names on a shared book are compared; no match is better than a wrong one.
 */

/** A name as comparable tokens: accents and punctuation gone, "Last, First" turned around. */
export function nameKey(name: string): string[] {
	const plain = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
	const [last, first] = plain.split(',', 2);
	const ordered = first === undefined ? plain : `${first} ${last}`;
	return ordered
		.replace(/[^\p{L}\p{N}\s]/gu, ' ')
		.split(/\s+/)
		.filter(Boolean);
}

/** Equal, or one is an initial of the other. */
const sameToken = (a: string, b: string) =>
	a === b || (a.length === 1 && b.startsWith(a)) || (b.length === 1 && a.startsWith(b));

/**
 * First and last names agree, and every middle name of the shorter appears, in order, among
 * the longer's. So "H. G. Wells" pairs with "Herbert George Wells", and "Mary Shelley" with
 * "Mary Wollstonecraft Shelley".
 */
export function namesAgree(a: string, b: string): boolean {
	const [short, long] = [nameKey(a), nameKey(b)].sort((x, y) => x.length - y.length);
	if (!short.length) return false;
	if (short.length === 1) return long.length === 1 && short[0] === long[0];
	if (!sameToken(short[0], long[0]) || !sameToken(short.at(-1)!, long.at(-1)!)) return false;
	let j = 1;
	for (const t of short.slice(1, -1)) {
		while (j < long.length - 1 && !sameToken(t, long[j])) j++;
		if (j >= long.length - 1) return false;
		j++;
	}
	return true;
}

/** The one Open Library author on the work whose name agrees, or null when none or several do. */
export function pairAuthor<A extends { key: string; name: string }>(
	calibreName: string,
	olAuthors: A[]
): A | null {
	const agree = olAuthors.filter((a) => namesAgree(calibreName, a.name));
	return agree.length === 1 ? agree[0] : null;
}

export type MatchState = 'matched' | 'unmatched' | 'conflict';

/** From the Wikidata items an author's books lead to. */
export function resolve(items: Iterable<string>): { state: MatchState; item?: string } {
	const distinct = [...new Set(items)];
	if (distinct.length === 1) return { state: 'matched', item: distinct[0] };
	return { state: distinct.length ? 'conflict' : 'unmatched' };
}
