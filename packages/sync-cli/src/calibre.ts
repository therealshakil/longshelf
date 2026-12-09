/**
 * Reads a Calibre library read-only (DR-0009, spec 003). Shared by `pnpm dev:calibre` and the
 * longshelf CLI so both read Calibre the same way. `metadata.db` is opened read-only and never
 * written (Longshelf principle 2).
 */
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { LibraryIdentity } from '@longshelf/shared/ingest';
import { VoicesSchema, type Book, type Voice } from '@longshelf/shared/library';
import type { LibrarySnapshot } from '@longshelf/shared/library/snapshot';

export interface CalibreFiles {
	/** Book uuid to its cover.jpg path. */
	cover: Map<string, string>;
	/** Book uuid to its EPUB path (local mode's reader). */
	epub: Map<string, string>;
	/** Book uuid to every format's path, e.g. EPUB, PDF, CBZ (spec 003 FR-004). */
	byFormat: Map<string, { format: string; path: string }[]>;
}

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' ',
	mdash: '—',
	ndash: '–',
	hellip: '…',
	lsquo: '‘',
	rsquo: '’',
	ldquo: '“',
	rdquo: '”'
};

/** Calibre stores descriptions as HTML; screens show plain paragraphs. */
export function htmlToText(html: string): string {
	return html
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n\n')
		.replace(/<[^>]*>/g, '')
		.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
			if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole;
			const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
			return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
		})
		.replace(/[ \t]+/g, ' ')
		.replace(/ ?\n ?/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/** Calibre uses year 101 for "no date". */
const yearOf = (date: string | null) => {
	const y = date?.slice(0, 4);
	return y && Number(y) >= 1000 ? y : undefined;
};

type Row = Record<string, string | number | null>;

/**
 * An ISBN as 13 digits, or undefined when it isn't a valid ISBN-10 or ISBN-13 (spec 007).
 * Hyphens and spaces are ignored; an ISBN-10 is converted.
 */
export function isbn13(raw: string): string | undefined {
	const s = raw.replace(/[\s-]/g, '').toUpperCase();
	if (/^\d{9}[\dX]$/.test(s)) {
		const sum = [...s].reduce((t, c, i) => t + (c === 'X' ? 10 : Number(c)) * (10 - i), 0);
		if (sum % 11 !== 0) return undefined;
		const body = `978${s.slice(0, 9)}`;
		return body + checkDigit13(body);
	}
	if (/^\d{13}$/.test(s) && checkDigit13(s.slice(0, 12)) === s[12]) return s;
	return undefined;
}

function checkDigit13(twelve: string): string {
	const sum = [...twelve].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0);
	return String((10 - (sum % 10)) % 10);
}

/** Calibre stores 0 to 10 (half stars); screens use 0 to 5. No rating or 0 means unrated. */
const ratingOf = (n: number | undefined) => (n && n > 0 ? Math.min(n, 10) / 2 : undefined);

/** The identifier types that name a public library book's source (spec 008 data-model.md). */
const SOURCE_KINDS = ['standardebooks', 'gutenberg', 'docsouth'] as const;
type SourceKind = (typeof SOURCE_KINDS)[number];

/**
 * `dbPath` lets dev read a copy of `metadata.db`; file paths still resolve under `root`.
 * `library` is Calibre's own id for the library (its `library_id` table) and the folder name, which
 * a mirror uses to refuse any other library (spec 008 FR-003a); absent only if the table is.
 */
export function readCalibreSnapshot(
	root: string,
	dbPath = join(root, 'metadata.db')
): {
	snapshot: LibrarySnapshot;
	files: CalibreFiles;
	library?: LibraryIdentity;
} {
	const db = new DatabaseSync(dbPath, {
		readOnly: true,
		timeout: 5000
	});
	try {
		db.exec('BEGIN');
		const all = (sql: string) => db.prepare(sql).all() as unknown as Row[];
		const group = <T>(rows: Row[], value: (r: Row) => T) => {
			const out = new Map<number, T[]>();
			for (const r of rows) {
				const k = Number(r.book);
				out.set(k, [...(out.get(k) ?? []), value(r)]);
			}
			return out;
		};
		const single = <T>(rows: Row[], value: (r: Row) => T) =>
			new Map(rows.map((r) => [Number(r.book), value(r)]));

		const authors = group(
			all(`SELECT l.book, a.id, a.name, a.sort FROM books_authors_link l
				JOIN authors a ON a.id = l.author ORDER BY l.book, l.id`),
			(r) => ({
				id: String(r.id),
				name: String(r.name),
				sort: String(r.sort || r.name)
			})
		);
		const tags = group(
			all(`SELECT l.book, t.name FROM books_tags_link l JOIN tags t ON t.id = l.tag
				ORDER BY l.book, t.name`),
			(r) => String(r.name)
		);
		const formats = group(
			all(`SELECT book, format, name FROM data ORDER BY book, format`),
			(r) => ({
				format: String(r.format),
				name: String(r.name)
			})
		);
		const comments = single(all(`SELECT book, text FROM comments`), (r) => String(r.text ?? ''));
		const publishers = single(
			all(`SELECT l.book, p.name FROM books_publishers_link l
				JOIN publishers p ON p.id = l.publisher`),
			(r) => String(r.name)
		);
		const series = single(
			all(`SELECT l.book, s.name FROM books_series_link l JOIN series s ON s.id = l.series`),
			(r) => String(r.name)
		);
		// Highest item_order first, so the book's first language is the one kept.
		const languages = single(
			all(`SELECT l.book, g.lang_code FROM books_languages_link l
				JOIN languages g ON g.id = l.lang_code ORDER BY l.book, l.item_order DESC`),
			(r) => String(r.lang_code)
		);
		const isbns = new Map<number, string>();
		for (const r of all(`SELECT book, val FROM identifiers WHERE type = 'isbn' ORDER BY id`)) {
			const isbn = isbn13(String(r.val ?? ''));
			if (isbn && !isbns.has(Number(r.book))) isbns.set(Number(r.book), isbn);
		}
		const sources = new Map<number, { kind: SourceKind; id: string }>();
		for (const r of all(`SELECT book, type, val FROM identifiers
			WHERE type IN (${SOURCE_KINDS.map((k) => `'${k}'`).join(', ')}) ORDER BY id`)) {
			const id = String(r.val ?? '').trim();
			if (id && !sources.has(Number(r.book)))
				sources.set(Number(r.book), { kind: String(r.type) as SourceKind, id });
		}
		const libraryRow = (() => {
			try {
				return all(`SELECT uuid FROM library_id LIMIT 1`)[0];
			} catch {
				return undefined;
			}
		})();
		const library: LibraryIdentity | undefined = libraryRow?.uuid
			? { id: String(libraryRow.uuid), name: basename(resolve(root)) }
			: undefined;
		const column = all(`SELECT id FROM custom_columns
			WHERE label = 'collection' AND datatype = 'text' AND is_multiple = 0`)[0];
		const columnId = column ? Number(column.id) : null;
		const ratings = single(
			all(`SELECT l.book, r.rating FROM books_ratings_link l JOIN ratings r ON r.id = l.rating`),
			(r) => Number(r.rating)
		);
		const collections =
			columnId === null
				? new Map<number, string>()
				: single(
						all(`SELECT l.book, c.value FROM books_custom_column_${columnId}_link l
							JOIN custom_column_${columnId} c ON c.id = l.value`),
						(r) => String(r.value)
					);
		// Multi-value text columns: each library's own genres (spec 002 R7), and chosen collections
		// that let a book sit in several sets beside the single Collection column.
		const multi = (label: string) => {
			const column = all(`SELECT id FROM custom_columns
				WHERE label = '${label}' AND datatype = 'text' AND is_multiple = 1`)[0];
			if (!column) return new Map<number, string[]>();
			const id = Number(column.id);
			return group(
				all(`SELECT l.book, v.value FROM books_custom_column_${id}_link l
					JOIN custom_column_${id} v ON v.id = l.value ORDER BY l.book, l.id`),
				(r) => String(r.value)
			);
		};
		const genres = multi('genres');
		const chosen = multi('collections');
		// One-value columns kept beside the book: the sourced first year (spec 008 FR-052), and
		// In its time's passages as JSON in a long-text column (FR-049).
		const plain = (label: string, datatype: 'int' | 'comments') => {
			const column = all(`SELECT id FROM custom_columns
				WHERE label = '${label}' AND datatype = '${datatype}'`)[0];
			if (!column) return new Map<number, unknown>();
			return single(
				all(`SELECT book, value FROM custom_column_${Number(column.id)}`),
				(r) => r.value
			);
		};
		const firstYears = plain('first_published', 'int');
		const voiceCells = plain('voices', 'comments');
		const voicesOf = (id: number, title: string): Voice[] | undefined => {
			const cell = voiceCells.get(id);
			if (cell === undefined || cell === null || cell === '') return undefined;
			try {
				const parsed = VoicesSchema.safeParse(JSON.parse(String(cell)));
				if (parsed.success) return parsed.data;
			} catch {
				// falls through to the note below
			}
			console.warn(`In its time left out for “${title}”: its Voices column isn’t valid.`);
			return undefined;
		};

		const files: CalibreFiles = {
			cover: new Map(),
			epub: new Map(),
			byFormat: new Map()
		};
		const books: Book[] = [];
		const news: Book[] = [];
		for (const r of all(`SELECT id, uuid, title, sort, series_index, timestamp, pubdate, path,
			has_cover FROM books`)) {
			const id = Number(r.id);
			const uuid = String(r.uuid);
			const dir = join(root, String(r.path));
			const bookFormats = formats.get(id) ?? [];
			const epub = bookFormats.find((f) => f.format === 'EPUB');
			if (epub) files.epub.set(uuid, join(dir, `${epub.name}.epub`));
			files.byFormat.set(
				uuid,
				bookFormats.map((f) => ({
					format: f.format,
					path: join(dir, `${f.name}.${f.format.toLowerCase()}`)
				}))
			);
			if (r.has_cover) files.cover.set(uuid, join(dir, 'cover.jpg'));
			const seriesName = series.get(id);
			const description = htmlToText(comments.get(id) ?? '');
			const bookTags = tags.get(id) ?? [];
			const book: Book = {
				id: uuid,
				title: String(r.title),
				authors: authors.get(id) ?? [],
				cover: r.has_cover
					? { url: `/__calibre/cover/${uuid}.jpg`, alt: `Cover of ${r.title}` }
					: undefined,
				description: description || undefined,
				series: seriesName ? { name: seriesName, index: Number(r.series_index) } : undefined,
				collection: collections.get(id),
				collections: chosen.get(id),
				genres: genres.get(id),
				voices: voicesOf(id, String(r.title)),
				tags: bookTags,
				formats: bookFormats.map((f) => f.format),
				addedAt: String(r.timestamp).slice(0, 10),
				pubYear: yearOf(r.pubdate === null ? null : String(r.pubdate)),
				firstYear: firstYears.has(id) ? String(firstYears.get(id)) : undefined,
				language: languages.get(id),
				publisher: publishers.get(id),
				sort: r.sort && r.sort !== r.title ? String(r.sort) : undefined,
				rating: ratingOf(ratings.get(id)),
				isbn: isbns.get(id),
				source: sources.get(id)
			};
			(bookTags.some((t) => t.toLowerCase() === 'news') ? news : books).push(book);
		}
		db.exec('COMMIT');
		return {
			snapshot: { readAt: new Date().toISOString(), books, news },
			files,
			library
		};
	} finally {
		db.close();
	}
}

/** The library named by the environment, or the one Calibre itself is set to. */
export function calibreLibraryPath(env: NodeJS.ProcessEnv = process.env): string {
	if (env.LONGSHELF_CALIBRE_LIBRARY) return resolve(env.LONGSHELF_CALIBRE_LIBRARY);
	const config =
		process.platform === 'darwin'
			? join(homedir(), 'Library/Preferences/calibre/global.py.json')
			: join(env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'calibre/global.py.json');
	const path = existsSync(config)
		? (JSON.parse(readFileSync(config, 'utf8')) as { library_path?: string }).library_path
		: undefined;
	if (!path)
		throw new Error('No Calibre library found. Set LONGSHELF_CALIBRE_LIBRARY to its folder.');
	return path;
}
