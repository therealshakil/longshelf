/**
 * The front page's per-device choices (spec 011): the shelf's order and view, and whether Read
 * next is open. One versioned localStorage key; storage can be unavailable, so reads and writes
 * never throw.
 */
import type { ShelfOrder } from './shelf.ts';

export const PREFS_KEY = 'longshelf.shelf.v1';

export interface ShelfPrefs {
	order: ShelfOrder;
	view: 'grid' | 'list';
	readNextOpen: boolean;
}

export const PREF_DEFAULTS: ShelfPrefs = { order: 'recent', view: 'grid', readNextOpen: false };

export function parsePrefs(raw: string | null): ShelfPrefs {
	try {
		const o = (raw ? JSON.parse(raw) : {}) as Partial<ShelfPrefs>;
		return {
			order: ['recent', 'title', 'author'].includes(o.order as string)
				? (o.order as ShelfOrder)
				: PREF_DEFAULTS.order,
			view: o.view === 'list' ? 'list' : 'grid',
			readNextOpen: o.readNextOpen === true
		};
	} catch {
		return { ...PREF_DEFAULTS };
	}
}

export function loadPrefs(): ShelfPrefs {
	try {
		return parsePrefs(localStorage.getItem(PREFS_KEY));
	} catch {
		return { ...PREF_DEFAULTS };
	}
}

export function savePrefs(p: ShelfPrefs): void {
	try {
		localStorage.setItem(PREFS_KEY, JSON.stringify(p));
	} catch {
		// private mode or full: the choice holds for this visit only
	}
}
