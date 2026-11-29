import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { CalibreRunner } from '../../src/fill/calibre-write.ts';
import { FillRefused, fillReportText, runFill } from '../../src/fill/run.ts';
import type { Http } from '../../src/fill/sources.ts';
import { makeLibrary } from '../make-library.ts';

const HEADER = 'batch,notable,author,title,lang,form,source,region,url';
const row = (id: string, title: string) =>
	`first,,Charles Dickens,${title},en,,Project Gutenberg,Europe,https://www.gutenberg.org/ebooks/${id}`;

let root: string;
let library: string;
let list: string;
beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'longshelf-fillrun-'));
	library = join(root, 'Showcase');
	mkdirSync(library);
	makeLibrary(library); // holds one book with the identifier gutenberg:98
	list = join(root, 'list.csv');
	writeFileSync(
		list,
		[HEADER, row('98', 'A Tale of Two Cities'), row('1400', 'Great Expectations'), row('46', 'A Christmas Carol'), 'later (scan),,X,Y,en,,HathiTrust,Europe,https://catalog.hathitrust.org/Record/1'].join('\n')
	);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const http: Http = {
	async get(url) {
		// The mirror has ebook 1400, not 46.
		return url.includes('/1400/pg1400-images-3.epub') ? new TextEncoder().encode('epub').buffer as ArrayBuffer : null;
	}
};

function calibre() {
	const calls: string[][] = [];
	const run: CalibreRunner = (args) => {
		calls.push(args);
		return { code: 0, stdout: args[0] === 'add' ? 'Added book ids: 2\n' : '', stderr: '' };
	};
	return { run, calls };
}

describe('runFill (spec 008 FR-020 to FR-024)', () => {
	it('skips what is there, adds what it can fetch, and reports the rest', async () => {
		const { run, calls } = calibre();
		const r = await runFill({ library, list, http, run });
		expect(r.skipped).toBe(1);
		expect(r.added).toEqual([{ title: 'Great Expectations', source: 'gutenberg:1400' }]);
		expect(r.failed).toEqual([
			{
				title: 'A Christmas Carol',
				source: 'gutenberg:46',
				reason: 'the Gutenberg mirror has no EPUB for ebook 46'
			}
		]);
		expect(calls.filter((c) => c[0] === 'add')).toHaveLength(1);
		expect(fillReportText(r, library)).toContain('Added 1, skipped 1 already there, 1 not added.');
	});

	it('fetches nothing on a dry run', async () => {
		const asked: string[] = [];
		const r = await runFill({
			library,
			list,
			dryRun: true,
			http: { get: async (u) => (asked.push(u), null) },
			run: calibre().run
		});
		expect(asked).toEqual([]);
		expect(r.planned.map((p) => p.source)).toEqual(['gutenberg:1400', 'gutenberg:46']);
	});

	it('refuses the personal library and a folder that is not a library', async () => {
		await expect(runFill({ library, list, http, privateLibrary: library })).rejects.toBeInstanceOf(
			FillRefused
		);
		const stray = join(root, 'stray');
		mkdirSync(stray);
		writeFileSync(join(stray, 'notes.txt'), 'x');
		await expect(runFill({ library: stray, list, http })).rejects.toThrow("isn't a Calibre library");
	});

	it('stops between books when asked', async () => {
		let n = 0;
		const r = await runFill({ library, list, http, run: calibre().run, stopping: () => n++ > 1 });
		expect(r.stopped).toBe(true);
		expect(r.added).toHaveLength(1);
	});
});
