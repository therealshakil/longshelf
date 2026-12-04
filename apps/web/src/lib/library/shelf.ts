/**
 * The Books tab's one shelf, in three orders (spec 011 US2), and the groups its rail jumps
 * between (US3). Pure, so it's unit-tested without a page.
 */
import { bookSortKey, type Book } from '@longshelf/shared/library';
import { headingLetter } from './letter-rail.ts';

export type ShelfOrder = 'recent' | 'title' | 'author';
export const SHELF_ORDERS: { value: ShelfOrder; label: string }[] = [
	{ value: 'recent', label: 'Recent' },
	{ value: 'title', label: 'Title' },
	{ value: 'author', label: 'Author' }
];

/**
 * One group on the shelf. `label` is its heading; `short` is what the rail shows. `year` is set
 * under Recent, so the rail can name each year once and mark its months.
 */
export interface ShelfGroup<T = Book> {
	key: string;
	label: string;
	short: string;
	year?: string;
	items: T[];
}

const DAY = 86_400_000;
const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' });
const MON = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });

/** The writer's filing form, "Austen, Jane", from Calibre; the title when there's no writer. */
const authorKey = (b: Book) => (b.authors[0]?.sort ?? b.authors[0]?.name ?? '').toLocaleLowerCase();

/** Group consecutive items that share a key, keeping their order. */
function runs<T>(items: T[], keyOf: (t: T) => string): [string, T[]][] {
	const out: [string, T[]][] = [];
	for (const it of items) {
		const k = keyOf(it);
		if (out.at(-1)?.[0] === k) out.at(-1)![1].push(it);
		else out.push([k, [it]]);
	}
	return out;
}

/** Letter groups: the letter is both heading and rail mark. */
export function letterGroups<T>(items: T[], sortKey: (t: T) => string): ShelfGroup<T>[] {
	const sorted = [...items].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
	return runs(sorted, (t) => headingLetter(sortKey(t))).map(([l, list]) => ({
		key: l === '#' ? 'other' : l,
		label: l,
		short: l,
		items: list
	}));
}

/** Newest first: This week, then one group per month, "November 2026". */
export function recentGroups(books: Book[], now: Date): ShelfGroup[] {
	const weekAgo = new Date(now.getTime() - 7 * DAY).toISOString().slice(0, 10);
	const sorted = [...books].sort(
		(a, b) => b.addedAt.localeCompare(a.addedAt) || bookSortKey(a).localeCompare(bookSortKey(b))
	);
	return runs(sorted, (b) => (b.addedAt > weekAgo ? 'week' : b.addedAt.slice(0, 7))).map(
		([k, list]) => {
			if (k === 'week')
				return {
					key: 'week',
					label: 'This week',
					short: 'Now',
					year: now.toISOString().slice(0, 4),
					items: list
				};
			const d = new Date(`${k}-01T00:00:00Z`);
			return {
				key: k,
				label: `${MONTH.format(d)} ${k.slice(0, 4)}`,
				short: MON.format(d),
				year: k.slice(0, 4),
				items: list
			};
		}
	);
}

/** The shelf in the chosen order. */
export function shelfGroups(books: Book[], order: ShelfOrder, now = new Date()): ShelfGroup[] {
	if (order === 'recent') return recentGroups(books, now);
	if (order === 'author')
		return letterGroups(books, (b) => `${authorKey(b)}\u0000${bookSortKey(b)}`);
	return letterGroups(books, bookSortKey);
}
