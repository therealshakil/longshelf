import { describe, expect, it } from 'vitest';
import fixtures from './fixtures/sources.json' with { type: 'json' };
import { lifeDates, parseAuthors, plausibleYear, yearOf } from './wikidata.ts';

const authors = parseAuthors(fixtures.sparql.results.bindings);

describe('parseAuthors', () => {
	it('reads one author per Open Library ID, with dates and article', () => {
		const [austen] = authors.get('OL21594A')!;
		expect(austen).toMatchObject({
			item: 'Q36322',
			birth: 1775,
			death: 1817,
			article: 'Jane_Austen'
		});
	});

	it('lists notable works by their earliest publication year', () => {
		const [austen] = authors.get('OL21594A')!;
		expect(austen.works.slice(0, 3)).toEqual([
			{ title: 'Sense and Sensibility', year: '1811' },
			{ title: 'Pride and Prejudice', year: '1813' },
			{ title: 'Mansfield Park', year: '1814' }
		]);
	});

	it('keeps an author with no notable works', () => {
		expect(authors.get('OL9000003A')![0].works).toEqual([]);
	});
});

describe('lifeDates', () => {
	it('formats as the sample authors do', () => {
		expect(lifeDates(authors.get('OL25342A')![0])).toBe('1797–1851 · English writer');
		expect(lifeDates({ birth: 1775, death: 1817, description: 'English novelist' })).toBe(
			'1775–1817 · English novelist'
		);
	});
	it('handles a living author and a missing description', () => {
		expect(lifeDates({ birth: 1947, description: 'American novelist' })).toBe(
			'Born 1947 · American novelist'
		);
		expect(lifeDates({ birth: 1775, death: 1817 })).toBe('1775–1817');
		expect(lifeDates({})).toBeUndefined();
	});
});

describe('DR-0005 date rule', () => {
	it('hides a year under 12 years after birth or over 100 after death', () => {
		expect(plausibleYear(1786, 1775, 1817)).toBe(false);
		expect(plausibleYear(1787, 1775, 1817)).toBe(true);
		expect(plausibleYear(1917, 1775, 1817)).toBe(true);
		expect(plausibleYear(1918, 1775, 1817)).toBe(false);
	});

	it('drops the year from the work, not the work', () => {
		const rows = parseAuthors([
			{
				olid: { value: 'OL1A' },
				item: { value: 'http://www.wikidata.org/entity/Q1' },
				birth: { value: '1775-01-01T00:00:00Z' },
				death: { value: '1817-01-01T00:00:00Z' },
				workLabel: { value: 'A Reprint' },
				pub: { value: '2003-01-01T00:00:00Z' }
			}
		]);
		expect(rows.get('OL1A')![0].works).toEqual([{ title: 'A Reprint' }]);
	});

	it('reads years before the common era', () => {
		expect(yearOf('-0500-01-01T00:00:00Z')).toBe(-500);
	});
});
