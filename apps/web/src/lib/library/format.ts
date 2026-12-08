import { VOICE_KINDS, type ReadingPosition, type Voice } from '@longshelf/shared/library';

/** Plain-words relative time for "Last read": "Yesterday, 22:40", "12 days ago". */
export function lastReadLabel(iso: string, now = new Date()): string {
	const d = new Date(iso);
	const days = Math.floor((startOfDay(now) - startOfDay(d)) / 86_400_000);
	const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
	if (days <= 0) return `Today, ${time}`;
	if (days === 1) return `Yesterday, ${time}`;
	if (days < 7) return d.toLocaleDateString('en-GB', { weekday: 'long' }) + `, ${time}`;
	return `${days} days ago`;
}

/** Whole days since a position was last read on this device. */
export function daysAway(iso: string, now = new Date()): number {
	return Math.floor((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
}

function startOfDay(d: Date): number {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** A file size in plain words: "240 KB", "1.2 MB". */
export function fileSize(bytes: number): string {
	if (bytes < 1000) return `${bytes} bytes`;
	const units = ['KB', 'MB', 'GB'];
	let v = bytes / 1000;
	let i = 0;
	while (v >= 1000 && i < units.length - 1) {
		v /= 1000;
		i++;
	}
	return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}

export const DEVICE_NAMES: Record<string, string> = { kobo: 'Kobo', 'this-device': 'this device' };

/** The position on this device, and the other device's position if it differs. */
export function splitPositions(positions: ReadingPosition[]) {
	const here = positions.find((p) => p.source === 'this-device') ?? positions[0];
	const other = positions.find((p) => p !== here);
	return { here, other };
}

/** A device by its own name (spec 004 FR-013), Kobo as "Kobo", anything else by its id. */
export const deviceName = (p: Pick<ReadingPosition, 'source' | 'deviceName'>) =>
	p.deviceName ?? DEVICE_NAMES[p.source] ?? p.source;

/**
 * The letter a cover stand-in shows at small sizes (spec 006 FR-019): the title's first letter
 * after a leading "The", "A" or "An", upper case.
 */
export function coverInitial(title: string): string {
	const t = title.trim();
	const rest = t.replace(/^(the|an|a)\s+/i, '');
	return (rest || t).charAt(0).toUpperCase();
}

/**
 * The book page's publication line (spec 007 T027, approved 2026-11-28):
 * "First published 1813 · This edition 2003 · English · EPUB" when the work is older than the
 * edition, otherwise "Published 2003 · English · EPUB".
 */
export function publicationLine(book: {
	pubYear?: string;
	firstYear?: string;
	formats: string[];
	source?: unknown;
}) {
	// A public edition's date is its release, not the book's (spec 008 FR-054): "This edition 2004".
	const edition = book.source ? 'This edition' : 'Published';
	const years =
		book.firstYear && book.firstYear !== book.pubYear
			? [`First published ${book.firstYear}`, book.pubYear && `This edition ${book.pubYear}`]
			: [book.pubYear && `${book.firstYear ? 'Published' : edition} ${book.pubYear}`];
	return [...years, 'English', book.formats.join(', ')].filter(Boolean).join(' · ');
}

/** "just now", "10 minutes ago", "3 hours ago", "2 days ago" (spec 007 Settings). */
export function agoLabel(iso: string, now = new Date()): string {
	const minutes = Math.floor((now.getTime() - Date.parse(iso)) / 60_000);
	if (minutes < 1) return 'just now';
	if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
	const days = Math.floor(hours / 24);
	return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

const SOURCE_NAMES: Record<string, string> = {
	openlibrary: 'Open Library',
	wikidata: 'Wikidata',
	wikipedia: 'Wikipedia',
	commons: 'Wikimedia Commons'
};

/** "Wikidata isn't answering just now. It'll try again later." (approved 2026-11-28). */
export function restingNote(sources: string[]): string | null {
	if (!sources.length) return null;
	const names = sources.map((s) => SOURCE_NAMES[s] ?? s);
	const who =
		names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
	return `${who} ${names.length === 1 ? 'isn’t' : 'aren’t'} answering just now. It’ll try again later.`;
}

/**
 * In its time's credit line (spec 008 FR-045, FR-045a): the passage's kind, then how its writer
 * stood to the book, from the years. "Preface, signed 1874"; "Literary history, written in 1921,
 * 92 years after the book appeared, looking back". Uses the first-published year only: an edition
 * year would give a wrong gap, so with none the gap is left out.
 */
export function voiceRelation(voice: Pick<Voice, 'kind' | 'year'>, firstYear?: string) {
	const kind = VOICE_KINDS[voice.kind];
	const first = firstYear ? Number(firstYear) : NaN;
	if (voice.kind === 'preface' || voice.kind === 'sponsor')
		return `${kind}, ${voice.year < first ? 'signed ' : ''}${voice.year}`;
	if (Number.isNaN(first)) return `${kind}, written in ${voice.year}`;
	const gap = voice.year - first;
	const when =
		gap < 0
			? 'before the book appeared'
			: gap === 0
				? 'the year the book appeared'
				: gap === 1
					? 'a year after the book appeared'
					: `${gap} years after the book appeared`;
	return `${kind}, written in ${voice.year}, ${when}${gap >= 30 ? ', looking back' : ''}`;
}

/**
 * Typographer's quotes for a quoted passage, on display only: the record keeps its source's
 * straight marks, and the wording is unchanged (owner, 2026-12-08). An opening mark follows the
 * start, a space, a bracket or a dash; every other single mark is an apostrophe or a closing one.
 */
export function curlyQuotes(s: string): string {
	return s
		.replace(/(^|[\s([{—–-])"/g, '$1“')
		.replace(/"/g, '”')
		.replace(/(^|[\s([{—–-“])'/g, '$1‘')
		.replace(/'/g, '’');
}
