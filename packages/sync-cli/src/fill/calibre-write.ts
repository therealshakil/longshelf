/**
 * Writing a public library's books into its own Calibre library (spec 008 FR-020 to FR-024).
 * Every write goes through `calibredb` (Longshelf principle 2); `metadata.db` is only ever read
 * here, to see which books are already in.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { FillKind } from './list.ts';

/** Runs one `calibredb` command. Injected in tests. */
export type CalibreRunner = (args: string[]) => { code: number; stdout: string; stderr: string };

export const runCalibredb: CalibreRunner = (args) => {
	const r = spawnSync('calibredb', args, { encoding: 'utf8', maxBuffer: 16e6 });
	if (r.error) throw new CalibreError(`calibredb didn't run (${r.error.message}). Is Calibre installed?`);
	return { code: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};

export class CalibreError extends Error {}

export const CALIBRE_BUSY =
	'Calibre has this library open. Close it, or switch Calibre to another library, then run again.';

/** The source identifiers already in a library, as `kind:id`. Empty for a new folder. */
export function existingSources(library: string): Set<string> {
	const db = join(library, 'metadata.db');
	if (!existsSync(db)) return new Set();
	const conn = new DatabaseSync(db, { readOnly: true, timeout: 5000 });
	try {
		const rows = conn
			.prepare(
				`SELECT type, val FROM identifiers WHERE type IN ('standardebooks', 'gutenberg', 'docsouth')`
			)
			.all() as { type: string; val: string }[];
		return new Set(rows.map((r) => `${r.type}:${r.val}`));
	} finally {
		conn.close();
	}
}

/**
 * A title short enough for a shelf: long descriptive titles of the period ("A Narrative of …;
 * Containing an Account of …") are cut at their first break, keeping at least 15 characters.
 */
export function shortTitle(title: string, max = 90): string {
	const clean = title.replace(/\s+/g, ' ').trim();
	if (clean.length <= max) return clean;
	const breaks = ['; ', ': ', '. ', ',--', '--', ' Containing ', ' Compiled ', ' With '];
	/** A full stop after an initial ("George M.") or a title ("Rev.", "Dr.") isn't a break. */
	const abbreviation = (at: number) =>
		/(?:^|[\s(])(?:[A-Z]|Rev|Revd|Mr|Mrs|Dr|St|Lieut|Capt|Gen|Col|Hon|Prof|Esq|Jr|Sr)$/.test(
			clean.slice(0, at)
		);
	const firstBreak = (b: string) => {
		for (let i = clean.indexOf(b, 15); i >= 0; i = clean.indexOf(b, i + 1))
			if (b !== '. ' || !abbreviation(i)) return i;
		return -1;
	};
	const cut = Math.min(...breaks.map(firstBreak).filter((i) => i >= 15), clean.length);
	const head = clean.slice(0, cut).replace(/[,;:.\s-]+$/, '');
	if (head.length <= max + 30) return head;
	return clean.slice(0, clean.lastIndexOf(' ', max)).replace(/[,;:.\s-]+$/, '') + '…';
}

export interface NewBook {
	kind: FillKind;
	/** The source's own id (identifier value). */
	id: string;
	title: string;
	author: string;
	/** ISO 639 language code from the list, e.g. `en`, `fr`. */
	lang: string;
	year?: string;
	/** Image to use as the cover, if the source gave one separately (DocSouth). */
	cover?: string;
	/**
	 * Leave the book without a cover, so the app draws its typeset binding (spec 006). Otherwise
	 * Calibre renders the EPUB's first page as a cover, which for DocSouth texts is a mostly blank page.
	 */
	noCover?: boolean;
	files: { format: 'EPUB' | 'KEPUB'; path: string }[];
}

function check(r: ReturnType<CalibreRunner>, what: string) {
	if (r.code === 0) return;
	const why = `${r.stderr}\n${r.stdout}`;
	if (/another calibre program|is running|library is locked/i.test(why)) throw new CalibreError(CALIBRE_BUSY);
	throw new CalibreError(`${what} failed: ${why.trim().split('\n').slice(-1)[0] || `exit ${r.code}`}`);
}

/**
 * Adds one book with all its files and metadata, or nothing: if any step after the add fails, the
 * new record is removed again (FR-024). Returns Calibre's book id.
 */
export function addBook(library: string, book: NewBook, run: CalibreRunner = runCalibredb): number {
	const epub = book.files.find((f) => f.format === 'EPUB');
	if (!epub) throw new CalibreError(`no EPUB to add for "${book.title}"`);
	const lib = ['--with-library', library];
	// With no cover wanted, an empty record first, then the file: `add_format` takes no cover.
	const empty = Boolean(book.noCover && !book.cover);
	const added = run([
		'add',
		...lib,
		'--duplicates',
		...(empty ? ['--empty'] : []),
		'--title',
		shortTitle(book.title),
		'--authors',
		book.author,
		'--languages',
		book.lang,
		'--identifier',
		`${book.kind}:${book.id}`,
		...(book.cover ? ['--cover', book.cover] : []),
		...(empty ? [] : [epub.path])
	]);
	check(added, 'calibredb add');
	const id = Number(/Added book ids?:\s*(\d+)/i.exec(added.stdout)?.[1]);
	if (!id) throw new CalibreError(`calibredb add didn't say which book it added: ${added.stdout.trim()}`);
	try {
		for (const f of book.files.filter((f) => empty || f !== epub))
			check(run(['add_format', ...lib, String(id), f.path]), `adding the ${f.format}`);
		if (book.year)
			check(
				run(['set_metadata', ...lib, String(id), '--field', `pubdate:${book.year}-01-01`]),
				'setting the year'
			);
	} catch (err) {
		run(['remove', ...lib, '--permanent', String(id)]);
		throw err;
	}
	return id;
}
