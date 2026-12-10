import { describe, expect, it } from 'vitest';
import fixtures from './fixtures/sources.json' with { type: 'json' };
import {
	lifeDates,
	parseAuthors,
	parseFacts,
	plausibleYear,
	writerLinks,
	yearOf
} from './wikidata.ts';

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

	it('links a work to its Wikipedia article, and keeps the ids for Read more (spec 008 FR-042, FR-043)', () => {
		const [a] = parseAuthors([
			{
				olid: { value: 'OL21594A' },
				item: { value: 'http://www.wikidata.org/entity/Q36322' },
				viaf: { value: '102333412' },
				loc: { value: 'n79032879' },
				workLabel: { value: 'Persuasion' },
				pub: { value: '1817-01-01T00:00:00Z' },
				workArticle: { value: 'https://en.wikipedia.org/wiki/Persuasion_(novel)' }
			},
			{
				olid: { value: 'OL21594A' },
				item: { value: 'http://www.wikidata.org/entity/Q36322' },
				workLabel: { value: 'Lady Susan' }
			}
		]).get('OL21594A')!;
		expect(a.works).toEqual([
			{
				title: 'Persuasion',
				year: '1817',
				href: 'https://en.wikipedia.org/wiki/Persuasion_(novel)'
			},
			{ title: 'Lady Susan' }
		]);
		expect(a.ids).toEqual({ openlibrary: 'OL21594A', viaf: '102333412', loc: 'n79032879' });
	});
});

describe('parseFacts', () => {
	it('gives a work its article and reads the Read more ids (spec 008 FR-042, FR-043)', () => {
		const w = parseFacts('Q220480', [
			{
				kind: { value: 'notable' },
				vLabel: { value: 'Mules and Men' },
				when: { value: '1935-01-01T00:00:00Z' },
				a: { value: 'https://en.wikipedia.org/wiki/Mules_and_Men' }
			},
			{ kind: { value: 'work' }, vLabel: { value: 'Seraph on the Suwanee' } },
			{ kind: { value: 'viaf' }, v: { value: '62824341' } },
			{ kind: { value: 'openlibrary' }, v: { value: 'OL41166A' } }
		]);
		expect(w.works).toEqual([
			{ title: 'Mules and Men', year: '1935', href: 'https://en.wikipedia.org/wiki/Mules_and_Men' },
			{ title: 'Seraph on the Suwanee' }
		]);
		expect(w.ids).toEqual({ viaf: '62824341', openlibrary: 'OL41166A' });
	});
});

describe('writerLinks', () => {
	it("follows FR-043's order, with Wikidata last", () => {
		const links = writerLinks({
			item: 'Q220480',
			article: 'Zora_Neale_Hurston',
			ids: {
				viaf: '62824341',
				snac: '123',
				loc: 'n79086453',
				openlibrary: 'OL41166A',
				gutenberg: '9'
			}
		});
		expect(links.map((l) => l.label)).toEqual([
			'Wikipedia',
			'Project Gutenberg',
			'Open Library',
			'Library of Congress',
			'SNAC',
			'VIAF',
			'Wikidata'
		]);
		expect(links[2].href).toBe('https://openlibrary.org/authors/OL41166A');
		expect(links[5].href).toBe('https://viaf.org/viaf/62824341');
	});

	it('leaves out what Wikidata does not hold, and an Open Library id that is not an author', () => {
		const links = writerLinks({ item: 'Q1', ids: { openlibrary: 'OL1W' } });
		expect(links.map((l) => l.label)).toEqual(['Wikidata']);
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
