import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isbn13, readCalibreSnapshot } from '../src/calibre.ts';
import { BOOK, makeLibrary, NEWS } from './make-library.ts';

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
