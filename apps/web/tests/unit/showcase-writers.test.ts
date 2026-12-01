import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildShowcaseWriters, parseCsv } from '../../src/lib/server/lookups/showcase-writers.ts';
import committed from '../../src/lib/server/lookups/showcase-writers.json';

// Spec 008 amendment 2, T043: the reviewed list the public lookups Worker imports.
const docs = new URL('../../../../docs/showcase/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, docs), 'utf8');

describe('showcase writers', () => {
	it('the committed JSON matches the CSVs (run scripts/showcase-writers.ts)', () => {
		expect(committed).toEqual(buildShowcaseWriters(read('writers.csv'), read('first-release.csv')));
	});

	it('holds only Wikidata item ids', () => {
		for (const w of Object.values(committed)) expect(w.qid).toMatch(/^Q\d+$/);
	});

	it('leaves out unchecked rows and rows without an item', () => {
		const writers =
			'author,qid,checked\nA,Q1,owner 2026-12-01\nB,Q2,\nC,,claude 2026-12-01\nD,x1,owner\n';
		expect(buildShowcaseWriters(writers, 'batch,author,title,source\n')).toEqual({
			A: { qid: 'Q1', scans: [] }
		});
	});

	it('collects later-batch HathiTrust scans per writer', () => {
		const release =
			'batch,author,title,source\n' +
			'first,A,Here,Project Gutenberg\n' +
			'later (scan),A,"Mhudi, a novel",HathiTrust\n' +
			'later (scan),A,"Mhudi, a novel",HathiTrust\n';
		expect(buildShowcaseWriters('author,qid,checked\nA,Q1,owner\n', release).A.scans).toEqual([
			'Mhudi, a novel'
		]);
	});

	it('parses quoted fields with commas, quotes and newlines', () => {
		expect(parseCsv('a,b\n"x, ""y""","line\nbreak"\r\n')).toEqual([
			{ a: 'x, "y"', b: 'line\nbreak' }
		]);
	});
});
