/**
 * Reader text settings (spec 002 FR-004, amended by spec 010 FR-001): one versioned localStorage key,
 * applied to every book on this device. Storage can be unavailable (private mode); reads and writes
 * never throw. Unknown or missing values fall back to their defaults (spec 010 FR-022).
 */
export const SETTINGS_KEY = 'longshelf.reader.v1';

/** Text sizes in px (spec 010 FR-008, research R4). */
export const SIZES = [14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 32] as const;
/** Before spec 010, `size` was an index into these. */
const OLD_SIZES = [15, 16, 18, 20, 22, 24, 28] as const;

export const FONTS = ['literata', 'source', 'garamond', 'gentium', 'atkinson', 'dyslexic'] as const;
export type Font = (typeof FONTS)[number];
export type Spacing = 'tight' | 'normal' | 'loose';
export type Margins = 'narrow' | 'medium' | 'wide';
export type PageMode = 'scroll' | 'pages';
export type ReaderTheme = 'system' | 'paper' | 'night';
export type Weight = 'regular' | 'medium' | 'bold';
export type Letters = 'normal' | 'wider' | 'widest';

export interface ReaderSettings {
	/** px, one of SIZES */
	size: number;
	font: Font;
	spacing: Spacing;
	margins: Margins;
	page: PageMode;
	theme: ReaderTheme;
	weight: Weight;
	letters: Letters;
	/** Justified text, hyphenated in the book's language (FR-016). */
	justify: boolean;
	/** Use the fonts the book carries (FR-017). */
	ownFonts: boolean;
	/** The page or location in the bottom margin while the bars are hidden (spec 013 FR-014). */
	placeNumber: boolean;
}

export const DEFAULTS: ReaderSettings = {
	size: 20,
	font: 'literata',
	spacing: 'normal',
	margins: 'medium',
	page: 'pages',
	theme: 'system',
	weight: 'regular',
	letters: 'normal',
	justify: false,
	ownFonts: false,
	placeNumber: false
};

const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T): T =>
	allowed.includes(v as T) ? (v as T) : d;

function parseSize(v: unknown): number {
	if (typeof v !== 'number' || !Number.isInteger(v)) return DEFAULTS.size;
	if ((SIZES as readonly number[]).includes(v)) return v;
	if (v >= 0 && v < OLD_SIZES.length) return OLD_SIZES[v];
	return DEFAULTS.size;
}

/** The next size up (1) or down (-1), staying at the ends. */
export function stepSize(size: number, dir: 1 | -1): number {
	const i = (SIZES as readonly number[]).indexOf(size);
	const at = i < 0 ? SIZES.indexOf(20) : i;
	return SIZES[Math.min(SIZES.length - 1, Math.max(0, at + dir))];
}

export function parseSettings(raw: string | null): ReaderSettings {
	if (!raw) return { ...DEFAULTS };
	try {
		const o = JSON.parse(raw) as Record<string, unknown>;
		if (!o || typeof o !== 'object') return { ...DEFAULTS };
		return {
			size: parseSize(o.size),
			font: pick(o.font, FONTS, DEFAULTS.font),
			spacing: pick(o.spacing, ['tight', 'normal', 'loose'], DEFAULTS.spacing),
			margins: pick(o.margins, ['narrow', 'medium', 'wide'], DEFAULTS.margins),
			page: pick(o.page, ['scroll', 'pages'], DEFAULTS.page),
			theme: pick(o.theme, ['system', 'paper', 'night'], DEFAULTS.theme),
			weight: pick(o.weight, ['regular', 'medium', 'bold'], DEFAULTS.weight),
			letters: pick(o.letters, ['normal', 'wider', 'widest'], DEFAULTS.letters),
			justify: o.justify === true,
			ownFonts: o.ownFonts === true,
			placeNumber: o.placeNumber === true
		};
	} catch {
		return { ...DEFAULTS };
	}
}

export function loadSettings(): ReaderSettings {
	try {
		return parseSettings(localStorage.getItem(SETTINGS_KEY));
	} catch {
		return { ...DEFAULTS };
	}
}

export function saveSettings(s: ReaderSettings): void {
	try {
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
	} catch {
		// Storage unavailable: the settings still apply for this visit.
	}
}

/** Measure (characters per line) for each margin setting. */
/** In `em`, so the line stays about 60 characters at every text size. */
export const MEASURE: Record<Margins, number> = { narrow: 33, medium: 28.5, wide: 24.5 };

/** The text column in pixels, for the renderer, which sets its own column width. */
export const measurePx = (s: Pick<ReaderSettings, 'size' | 'margins'>, rootPx = 16) =>
	Math.round(((MEASURE[s.margins] * s.size) / 16) * rootPx);
export const LEADING: Record<Spacing, number> = { tight: 1.5, normal: 1.7, loose: 1.9 };

/**
 * Saved place per book on this device (spec 004 data-model.md). `readAt` is when it was read;
 * `syncedAt` is the `readAt` the mirror last confirmed, so a place with `readAt > syncedAt` (or
 * never synced) is still to send. Older entries (spec 002) are upgraded on read.
 */
export const PLACE_PREFIX = 'longshelf.reader.place.';
const placeKey = (bookId: string) => `${PLACE_PREFIX}${bookId}`;

export interface SavedPlace {
	cfi: string;
	/** Through the whole book, 0–1 (as foliate reports it). */
	fraction: number;
	chapterLabel: string;
	/** Kept for spec 002 entries; same as `readAt` for new ones. */
	savedAt: string;
	/** The chapter's document within the file. */
	href: string;
	/** 0–100 through the book. */
	percent: number;
	furthestPercent: number;
	furthestHref: string;
	/** The file the CFI belongs to (its content hash), when known. */
	fileSha256?: string;
	readAt: string;
	syncedAt: string | null;
}

/** A stored entry in its current shape, or null if unreadable. */
export function parsePlace(raw: string | null): SavedPlace | null {
	if (!raw) return null;
	try {
		const o = JSON.parse(raw) as Partial<SavedPlace>;
		if (typeof o.cfi !== 'string' || typeof o.fraction !== 'number') return null;
		const readAt = o.readAt ?? o.savedAt ?? new Date(0).toISOString();
		const percent = typeof o.percent === 'number' ? o.percent : Math.round(o.fraction * 1000) / 10;
		return {
			cfi: o.cfi,
			fraction: o.fraction,
			chapterLabel: o.chapterLabel ?? '',
			savedAt: o.savedAt ?? readAt,
			href: o.href ?? '',
			percent,
			furthestPercent: Math.max(o.furthestPercent ?? percent, percent),
			furthestHref: o.furthestHref ?? o.href ?? '',
			...(o.fileSha256 ? { fileSha256: o.fileSha256 } : {}),
			readAt,
			syncedAt: o.syncedAt ?? null
		};
	} catch {
		return null;
	}
}

export function loadPlace(bookId: string): SavedPlace | null {
	try {
		return parsePlace(localStorage.getItem(placeKey(bookId)));
	} catch {
		return null;
	}
}

/**
 * Save a place unless the stored one was read later (another tab, or a place adopted from
 * another device): nothing ever moves back. Returns whether it was written.
 */
export function savePlace(bookId: string, place: SavedPlace): boolean {
	try {
		const current = loadPlace(bookId);
		if (current && Date.parse(current.readAt) > Date.parse(place.readAt)) return false;
		localStorage.setItem(placeKey(bookId), JSON.stringify(place));
		return true;
	} catch {
		// Storage unavailable: the place is kept for this visit only.
		return false;
	}
}

/** Every saved place on this device, by book id. */
export function allPlaces(): Map<string, SavedPlace> {
	const out = new Map<string, SavedPlace>();
	try {
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (!key?.startsWith(PLACE_PREFIX)) continue;
			const place = parsePlace(localStorage.getItem(key));
			if (place) out.set(key.slice(PLACE_PREFIX.length), place);
		}
	} catch {
		// Storage unavailable: nothing saved.
	}
	return out;
}

/** True when the mirror hasn't confirmed this place yet. */
export const isPending = (p: SavedPlace) =>
	p.syncedAt === null || Date.parse(p.readAt) > Date.parse(p.syncedAt);

/** Record that the mirror holds this place, unless it has moved on since it was sent. */
export function markSynced(bookId: string, readAt: string): void {
	const current = loadPlace(bookId);
	if (!current || current.readAt !== readAt) return;
	try {
		localStorage.setItem(placeKey(bookId), JSON.stringify({ ...current, syncedAt: readAt }));
	} catch {
		// Storage unavailable: it will be sent again, which is harmless.
	}
}
