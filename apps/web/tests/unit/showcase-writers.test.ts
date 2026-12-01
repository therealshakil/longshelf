import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { titleKey } from '@longshelf/shared/library/bibliography';
import {
	buildShowcaseWriters,
	parseCsv,
	parseReviews,
	scanKey
} from '../../src/lib/server/lookups/showcase-writers.ts';
import committed from '../../src/lib/server/lookups/showcase-writers.json';

// Spec 008 amendment 2, T043: the reviewed list the public lookups Worker imports.
const docs = new URL('../../../../docs/showcase/', import.meta.url);
const read = (name: string) => readFileSync(new URL(name, docs), 'utf8');

describe('showcase writers', () => {
	it('the committed JSON matches the CSVs (run scripts/showcase-writers.ts)', () => {
		expect(committed).toEqual(
			buildShowcaseWriters(
				read('writers.csv'),
				read('first-release.csv'),
				read('writer-review.csv')
			)
		);
	});

	it('applies only checked review rows, grouped by writer (amendment 3, FR-037)', () => {
		const csv =
			'author,action,field,value,reason,checked\n' +
			'A,pin,related,P2,why,owner 2026-12-01\n' +
			'A,pin,related,P1,why,owner 2026-12-01\n' +
			'A,hide,related,X,why,owner 2026-12-01\n' +
			'A,hide,place,Y,why,owner 2026-12-01\n' +
			'A,hide,work,Z,why,\n' +
			'A,hide,description,,why,owner 2026-12-01\n';
		const expected = {
			pin: ['P2', 'P1'],
			related: ['X'],
			places: ['Y'],
			description: true
		};
		expect(parseReviews(csv)).toEqual({ A: expected });
		const head = 'author,action,field,value,reason,checked\n';
		expect(() => parseReviews(`${head}A,hide,bio,X,why,owner\n`)).toThrow();
		expect(() => parseReviews(`${head}A,pin,work,X,why,owner\n`)).toThrow();
		expect(
			buildShowcaseWriters('author,qid,checked\nA,Q1,owner\n', 'batch,author,title,source\n', csv).A
				.review
		).toEqual(expected);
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
			scanKey('Mhudi, a novel')
		]);
	});

	it('keeps scans as fingerprints, so no title words are stored', () => {
		for (const w of Object.values(committed))
			for (const key of w.scans) expect(key).toMatch(/^[0-9a-f]{8}$/);
	});

	it('matches a catalogue title to the plain work title', () => {
		expect(titleKey("The captain's daughter / by Alexander L.M. Puschkin")).toBe(
			titleKey("The Captain's Daughter")
		);
		expect(scanKey('Mhudi: an epic of South African native life')).toBe(scanKey('Mhudi'));
		expect(scanKey("The Captain's Daughter")).toBe(
			scanKey("The captain's daughter : a Russian romance")
		);
		expect(scanKey('Mhudi')).not.toBe(scanKey('Native Life in South Africa'));
	});

	it('parses quoted fields with commas, quotes and newlines', () => {
		expect(parseCsv('a,b\n"x, ""y""","line\nbreak"\r\n')).toEqual([
			{ a: 'x, "y"', b: 'line\nbreak' }
		]);
	});
});
