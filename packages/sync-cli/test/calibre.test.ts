import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { isbn13, readCalibreSnapshot } from '../src/calibre.ts';
import { BOOK, LIBRARY_ID, makeLibrary, NEWS } from './make-library.ts';

let root: string;
let dir: string;
beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), 'longshelf-cli-'));
	({ dir } = makeLibrary(root));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('readCalibreSnapshot', () => {
	it('reads title sort and rating, and leaves metadata.db unchanged', () => {
		const before = readFileSync(join(root, 'metadata.db'));
		const { snapshot } = readCalibreSnapshot(root);
		expect(readFileSync(join(root, 'metadata.db')).equals(before)).toBe(true);
		expect(snapshot.books[0]).toMatchObject({
			id: BOOK,
			sort: 'Tale of Two Cities, A',
			rating: 4,
			formats: ['EPUB', 'PDF']
		});
	});

	it('omits sort when it equals the title, and rating when there is none', () => {
		const news = readCalibreSnapshot(root).snapshot.news[0];
		expect(news.id).toBe(NEWS);
		expect(news.sort).toBeUndefined();
		expect(news.rating).toBeUndefined();
	});

	it('keeps the book’s first language, and none when Calibre has none', () => {
		const { snapshot } = readCalibreSnapshot(root);
		expect(snapshot.books[0].language).toBe('eng');
		expect(snapshot.news[0].language).toBeUndefined();
	});

	it('lists every format with its path', () => {
		const { files } = readCalibreSnapshot(root);
		expect(files.byFormat.get(BOOK)).toEqual([
			{ format: 'EPUB', path: join(dir, 'A Tale of Two Cities.epub') },
			{ format: 'PDF', path: join(dir, 'A Tale of Two Cities.pdf') }
		]);
		expect(files.byFormat.get(NEWS)).toEqual([]);
	});
});

describe('isbn13', () => {
	it('converts a valid ISBN-10, hyphens and all', () => {
		expect(isbn13('0-14-143960-2')).toBe('9780141439600');
	});
	it('keeps a valid ISBN-13', () => {
		expect(isbn13('978-0-14-143984-6')).toBe('9780141439846');
	});
	it('accepts an X check digit', () => {
		expect(isbn13('0-8044-2957-X')).toBe('9780804429573');
	});
	it('drops a bad check digit', () => {
		expect(isbn13('9780141439847')).toBeUndefined();
		expect(isbn13('0141439601')).toBeUndefined();
		expect(isbn13('not an isbn')).toBeUndefined();
	});
	it('is set on the book, from its isbn identifier only', () => {
		expect(readCalibreSnapshot(root).snapshot.books[0].isbn).toBe('9780141439600');
		expect(readCalibreSnapshot(root).snapshot.news[0].isbn).toBeUndefined();
	});
});

describe('spec 008: library identity and book source', () => {
	it("reads Calibre's library id and the folder name", () => {
		const { library } = readCalibreSnapshot(root);
		expect(library?.id).toBe(LIBRARY_ID);
		expect(library?.name).toBeTruthy();
	});

	it('sets the source from a gutenberg, standardebooks or docsouth identifier only', () => {
		expect(readCalibreSnapshot(root).snapshot.books[0].source).toEqual({
			kind: 'gutenberg',
			id: '98'
		});
		expect(readCalibreSnapshot(root).snapshot.news[0].source).toBeUndefined();
	});

	it('reads the real test library, made with calibredb', () => {
		const fixture = join(import.meta.dirname, 'fixtures/library');
		expect(readCalibreSnapshot(fixture).library).toEqual({
			id: '45958529-a177-4976-97f0-dbba82fbc5c3',
			name: 'library'
		});
	});
});

describe('spec 008 amendment 5: first year and In its time', () => {
	const voice = {
		kind: 'history',
		who: 'Benjamin Brawley',
		year: 1921,
		work: 'The Negro in Literature and Art in the United States',
		url: 'https://www.gutenberg.org/ebooks/35063',
		text: ['A passage, quoted.']
	};
	const withColumns = (voices: string) => {
		const other = mkdtempSync(join(tmpdir(), 'longshelf-cli-'));
		makeLibrary(other);
		const db = new DatabaseSync(join(other, 'metadata.db'));
		db.exec(`
			INSERT INTO custom_columns VALUES (7, 'first_published', 'int', 0), (8, 'voices', 'comments', 0);
			CREATE TABLE custom_column_7 (id INTEGER PRIMARY KEY, book INTEGER, value INTEGER);
			CREATE TABLE custom_column_8 (id INTEGER PRIMARY KEY, book INTEGER, value TEXT);
			INSERT INTO custom_column_7 (book, value) VALUES (1, 1859);
		`);
		db.prepare('INSERT INTO custom_column_8 (book, value) VALUES (1, ?)').run(voices);
		db.close();
		return other;
	};

	it('reads the sourced first year and the passages', () => {
		const other = withColumns(JSON.stringify([voice]));
		const [book] = readCalibreSnapshot(other).snapshot.books;
		expect(book.firstYear).toBe('1859');
		expect(book.voices).toEqual([voice]);
		rmSync(other, { recursive: true, force: true });
	});

	it('leaves both out when a library has neither column', () => {
		const [book] = readCalibreSnapshot(root).snapshot.books;
		expect(book.firstYear).toBeUndefined();
		expect(book.voices).toBeUndefined();
	});

	it('drops a cell that is not valid, and says which book', () => {
		const other = withColumns('[{"kind":"summary"}]');
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(readCalibreSnapshot(other).snapshot.books[0].voices).toBeUndefined();
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('A Tale of Two Cities'));
		warn.mockRestore();
		rmSync(other, { recursive: true, force: true });
	});
});
