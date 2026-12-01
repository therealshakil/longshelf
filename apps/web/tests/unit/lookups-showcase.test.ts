import { describe, expect, it } from 'vitest';
import fixtures from '../../src/lib/server/lookups/fixtures/showcase.json' with { type: 'json' };
import {
	factsQuery,
	parseFacts,
	parseRelated,
	relatedQuery
} from '../../src/lib/server/lookups/wikidata.ts';
import { parseIntro } from '../../src/lib/server/lookups/wikipedia.ts';

// Spec 008 amendment 2 (A2-4), T045 and T046: real answers recorded 2026-12-01 for Zora Neale
// Hurston (Q220480) and Israel Campbell (Q126183287, a thin entry with no movement).
type Bindings = Parameters<typeof parseFacts>[1];
const facts = (q: string) =>
	(fixtures.facts as Record<string, { results: { bindings: Bindings } }>)[q].results.bindings;
const related = (q: string) =>
	(fixtures.related as Record<string, { results: { bindings: Bindings } }>)[q].results.bindings;

describe('writer facts from Wikidata', () => {
	it('only ever puts a checked item id into a query', () => {
		expect(() => factsQuery('Q1 } DELETE')).toThrow();
		expect(() => relatedQuery('wd:Q1', [])).toThrow();
		expect(relatedQuery('Q1', ['Q1', 'Q2', 'nope'])).toContain('IN (wd:Q2)');
	});

	it('leaves letters out of a writer’s works (amendment 3, FR-035)', () => {
		expect(
			factsQuery('Q220480').match(/FILTER NOT EXISTS \{ \?v wdt:P31 wd:Q133492 \}/g)
		).toHaveLength(2);
	});

	it("reads Hurston's dates, places, works and archive ids", () => {
		const w = parseFacts('Q220480', facts('Q220480'));
		expect([w.birth, w.death, w.article]).toEqual([1891, 1960, 'Zora_Neale_Hurston']);
		expect(w.places.length).toBeLessThanOrEqual(6);
		expect(w.places[0]).toEqual({ label: 'Born', place: 'Notasulga', year: 1891 });
		expect(w.places.at(-1)).toEqual({ label: 'Died', place: 'Fort Pierce', year: 1960 });
		const stages = w.places.map((p) => p.label);
		expect(stages.indexOf('Lived')).toBeGreaterThan(stages.lastIndexOf('Studied'));
		expect(w.works).toContainEqual({ title: 'Mules and Men', year: '1935' });
		expect(new Set(w.works.map((x) => x.title)).size).toBe(w.works.length);
		expect(w.ids.loc).toBe('n79086453');
	});

	it('keeps a thin entry thin, with nothing invented', () => {
		const w = parseFacts('Q126183287', facts('Q126183287'));
		expect(w.places).toEqual([{ label: 'Born', place: 'Russellville', year: 1815 }]);
		expect([w.works, w.article, w.ids]).toEqual([[], undefined, {}]);
	});
});

describe('related writers from Wikidata', () => {
	it('names each related writer once, by their closest tie, with their articles', () => {
		const r = parseRelated(related('Q220480'));
		expect(new Set(r.map((x) => x.item)).size).toBe(r.length);
		// Also a Harlem Renaissance peer, but the co-authorship is the tie that counts.
		expect(r).toContainEqual(
			expect.objectContaining({ name: 'Langston Hughes', how: 'coauthor', work: 'Mule Bone' })
		);
		expect(r).toContainEqual(
			expect.objectContaining({
				name: 'Nella Larsen',
				how: 'movement',
				movement: 'Harlem Renaissance'
			})
		);
		expect(r).toContainEqual(
			expect.objectContaining({
				name: 'Toni Morrison',
				how: 'influenced',
				article: 'Toni_Morrison'
			})
		);
	});

	it('asks for influences before movement peers, from the writer outward', () => {
		const q = relatedQuery('Q220480', []);
		expect(q).toContain('hint:optimizer "None"');
		expect(q).toMatch(/ORDER BY \(\?how = "movement"\)/);
	});

	it('has nothing for a writer with no movement or influences', () => {
		expect(parseRelated(related('Q126183287'))).toEqual([]);
	});
});

describe('Wikipedia introduction', () => {
	it('keeps the whole introduction, in paragraphs, with the article named', () => {
		const i = parseIntro(fixtures.intro['Zora Neale Hurston'])!;
		expect(i.title).toBe('Zora Neale Hurston');
		expect(i.page).toBe('https://en.wikipedia.org/wiki/Zora_Neale_Hurston');
		expect(i.text.split('\n\n').length).toBeGreaterThan(1);
		expect(i.text.startsWith('Zora Neale Hurston (January 7, 1891')).toBe(true);
		expect(i.file).toBeTruthy();
	});

	it('gives nothing for a missing or disambiguation page', () => {
		expect(parseIntro({ query: { pages: [{ title: 'X', missing: true }] } })).toBeNull();
		expect(
			parseIntro({
				query: {
					pages: [
						{
							title: 'John Brown',
							extract: 'John Brown may refer to:',
							fullurl: 'https://en.wikipedia.org/wiki/John_Brown',
							pageprops: { disambiguation: '' }
						}
					]
				}
			})
		).toBeNull();
	});
});
