import { describe, expect, it } from 'vitest';
import {
	addBook,
	CALIBRE_BUSY,
	shortTitle,
	type CalibreRunner,
	type NewBook
} from '../../src/fill/calibre-write.ts';

const BOOK: NewBook = {
	kind: 'standardebooks',
	id: 'claude-mckay/banjo',
	title: 'Banjo',
	author: 'Claude McKay',
	lang: 'en',
	year: '1929',
	files: [
		{ format: 'EPUB', path: '/tmp/x/book.epub' },
		{ format: 'KEPUB', path: '/tmp/x/book.kepub' }
	]
};

function runner(answers: Record<string, ReturnType<CalibreRunner>> = {}) {
	const calls: string[][] = [];
	const run: CalibreRunner = (args) => {
		calls.push(args);
		return answers[args[0]] ?? { code: 0, stdout: args[0] === 'add' ? 'Added book ids: 7\n' : '', stderr: '' };
	};
	return { run, calls };
}

describe('shortTitle', () => {
	it('keeps a short title and cuts a long period title at its first break', () => {
		expect(shortTitle('Banjo')).toBe('Banjo');
		expect(
			shortTitle(
				'Narrative of Sojourner Truth; a Bondswoman of Olden Time, Emancipated by the New York Legislature in the Early Part of the Present Century'
			)
		).toBe('Narrative of Sojourner Truth');
		expect(
			shortTitle(
				'A Narrative of the Uncommon Sufferings, and Surprizing Deliverance of Briton Hammon, a Negro Man,--Servant to General Winslow, of Marshfield, in New-England'
			)
		).toBe(
			'A Narrative of the Uncommon Sufferings, and Surprizing Deliverance of Briton Hammon, a Negro Man'
		);
	});
});

describe('addBook (spec 008 FR-021 to FR-024)', () => {
	it('adds through calibredb with the source identifier, then the KEPUB and the year', () => {
		const { run, calls } = runner();
		expect(addBook('/lib', BOOK, run)).toBe(7);
		expect(calls.map((c) => c[0])).toEqual(['add', 'add_format', 'set_metadata']);
		expect(calls[0]).toEqual([
			'add',
			'--with-library',
			'/lib',
			'--duplicates',
			'--title',
			'Banjo',
			'--authors',
			'Claude McKay',
			'--languages',
			'en',
			'--identifier',
			'standardebooks:claude-mckay/banjo',
			'/tmp/x/book.epub'
		]);
		expect(calls[1]).toEqual(['add_format', '--with-library', '/lib', '7', '/tmp/x/book.kepub']);
		expect(calls[2]).toEqual([
			'set_metadata',
			'--with-library',
			'/lib',
			'7',
			'--field',
			'pubdate:1929-01-01'
		]);
	});

	it('removes the new record if a later step fails, so nothing is half-added', () => {
		const { run, calls } = runner({ add_format: { code: 1, stdout: '', stderr: 'bad file' } });
		expect(() => addBook('/lib', BOOK, run)).toThrow('adding the KEPUB failed: bad file');
		expect(calls.at(-1)).toEqual(['remove', '--with-library', '/lib', '--permanent', '7']);
	});

	it('says plainly when Calibre has the library open', () => {
		const { run } = runner({
			add: {
				code: 1,
				stdout: '',
				stderr: 'Another calibre program such as calibre-server or the main calibre program is running.'
			}
		});
		expect(() => addBook('/lib', BOOK, run)).toThrow(CALIBRE_BUSY);
	});
});
