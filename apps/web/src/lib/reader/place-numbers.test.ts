import { DOMParser } from '@xmldom/xmldom';
import { describe, expect, it } from 'vitest';
import type { FoliateView } from './foliate.d.ts';
import {
	cleanLabel,
	ncxPageList,
	nearestSpot,
	PlaceNumbers,
	printPages,
	sentenceStart,
	type PageItem
} from './place-numbers.ts';

/** Links look like "3#p12": section 3. */
const sectionOf = (href: string) => {
	const n = Number(href.split('#')[0]);
	return Number.isInteger(n) ? n : undefined;
};
const list = (...labels: [string, number][]): PageItem[] =>
	labels.map(([label, section]) => ({ label, href: `${section}#p${label}` }));

const sections = [{ size: 3000 }, { size: 0 }, { size: 4500, linear: 'no' }, { size: 6000 }];

describe('print page labels', () => {
	it('drops brackets and a leading Pg, Page or p', () => {
		for (const l of ['250', '[Pg 250]', '[250]', 'Page 250', 'p. 250', 'p250', ' {250} '])
			expect(cleanLabel(l)).toBe('250');
	});
	it('leaves roman numerals and other labels alone', () => {
		expect(cleanLabel('[Pg xii]')).toBe('xii');
		expect(cleanLabel('Plate 4')).toBe('Plate 4');
		expect(cleanLabel('[]')).toBe('');
	});
});

describe('trusting a print list (FR-021)', () => {
	it('keeps a sound list, skipped numbers and all, in book order', () => {
		const pages = printPages(list(['1', 1], ['2', 1], ['5', 2], ['6', 3], ['iv', 0]), sectionOf);
		expect(pages?.map((p) => p.label)).toEqual(['iv', '1', '2', '5', '6']);
	});
	it('keeps an excerpt that starts late', () => {
		expect(printPages(list(['142', 0], ['143', 0], ['144', 1]), sectionOf)).toHaveLength(3);
	});
	it('refuses a missing, single or all-the-same list', () => {
		expect(printPages(null, sectionOf)).toBeNull();
		expect(printPages(list(['Fool Night v01 (Digital)', 0]), sectionOf)).toBeNull();
		expect(
			printPages(
				Array.from({ length: 30 }, () => ({ label: 'i', href: '0#a' })),
				sectionOf
			)
		).toBeNull();
	});
	it('refuses a list whose links mostly lead nowhere', () => {
		const bad = Array.from({ length: 9 }, (_, i) => ({ label: `${i + 1}`, href: 'gone#x' }));
		expect(printPages([...bad, ...list(['10', 1], ['11', 1])], sectionOf)).toBeNull();
	});
	it('refuses numbers that keep falling', () => {
		expect(
			printPages(list(['9', 0], ['7', 0], ['8', 0], ['3', 1], ['2', 1], ['1', 1]), sectionOf)
		).toBeNull();
	});
});

describe('the NCX print list (R7)', () => {
	const parse = (xml: string) =>
		new DOMParser().parseFromString(xml, 'application/xml') as unknown as Document;
	const book = (xml: string | Error) =>
		({
			sections: [],
			resources: { ncxPath: 'OEBPS/toc.ncx' },
			loadText: async () => {
				if (xml instanceof Error) throw xml;
				return xml;
			}
		}) as unknown as FoliateView['book'];

	it('reads labels and resolves links from the NCX’s own folder', async () => {
		const xml = `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><pageList>
			<pageTarget><navLabel><text>[Pg 3]</text></navLabel><content src="text/a%20b.xhtml#p3"/></pageTarget>
		</pageList></ncx>`;
		expect(await ncxPageList(book(xml), parse)).toEqual([
			{ label: '[Pg 3]', href: 'OEBPS/text/a b.xhtml#p3' }
		]);
	});
	it('counts an unreadable or absent file as no list', async () => {
		expect(await ncxPageList(book(new Error('gone')), parse)).toEqual([]);
		expect(await ncxPageList({ sections: [] } as unknown as FoliateView['book'], parse)).toEqual(
			[]
		);
	});
});

describe('locations', () => {
	const n = new PlaceNumbers(sections, null); // 9,000 bytes that count
	it('counts 1,500 bytes each, from 1 to the total', () => {
		expect([n.kind, n.total]).toEqual(['location', 6]);
		expect([0, 0.1, 0.5, 1].map((f) => n.locationAt(f))).toEqual([1, 1, 4, 6]);
	});
	it('goes back to the section it came from', () => {
		expect(n.sectionAt(1)).toEqual({ index: 0, fraction: 0.25 });
		expect(n.sectionAt(3)).toEqual({ index: 3, fraction: 0.125 });
		for (let i = 1; i <= n.total; i++) {
			const { index, fraction } = n.sectionAt(i);
			expect(n.locationAt(n.sectionStart(index) + (fraction * sections[index].size) / 9000)).toBe(
				i
			);
		}
	});
	it('reads "Location 1,340 of 1,340"', () => {
		const long = new PlaceNumbers([{ size: 1340 * 1500 }], null);
		expect(long.location(1340)).toEqual({
			kind: 'location',
			before: 'Location',
			number: '1,340',
			total: '1,340',
			margin: '1,340'
		});
	});
	it('finds what was typed, staying in the book', () => {
		expect(['4', ' 4 ', '0', '99', '', 'x', 'xii', '-3'].map((t) => n.find(t))).toEqual([
			{ location: 4 },
			{ location: 4 },
			{ location: 1 },
			{ location: 6 },
			null,
			null,
			null,
			null
		]);
		expect(new PlaceNumbers([{ size: 3_000_000 }], null).find('1,340')).toEqual({ location: 1340 });
	});
});

describe('print pages', () => {
	const pages = printPages(
		list(['ix', 0], ['x', 0], ['1', 1], ['2', 1], ['4', 2], ['358', 2], ['iv', 0]),
		sectionOf
	);
	const n = new PlaceNumbers([...sections, { size: 900 }], pages);
	const line = (label: string | undefined, section: number) => {
		const p = n.page(label, section);
		return [p.before, p.number, p.total, p.margin];
	};
	it('totals to the highest number, not the last entry', () => {
		expect([n.kind, n.total]).toEqual(['page', 358]);
	});
	it('names each state (data model)', () => {
		expect(line('2', 1)).toEqual(['Page', '2', '358', '2']);
		expect(line('x', 0)).toEqual(['Page', 'x', undefined, 'x']);
		expect(line(undefined, 0)).toEqual(['Before page', 'ix', undefined, '']);
		expect(line('358', 3)).toEqual(['After page', '358', undefined, '']);
	});
	it('finds numbers, roman numerals, skipped pages and the ends', () => {
		const found = (t: string) => {
			const target = n.find(t);
			return target && 'page' in target ? target.page.label : target;
		};
		expect(['2', 'X', '3', '999', '0', '', 'nope'].map(found)).toEqual([
			'2',
			'x',
			'2',
			'358',
			'1',
			null,
			null
		]);
	});
});

describe('stops along the bar (spec 014)', () => {
	it('gives every location one, end to end', () => {
		const spots = new PlaceNumbers(sections, null).spots();
		expect(spots.map((s) => s.place.number)).toEqual(['1', '2', '3', '4', '5', '6']);
		expect([spots[0].at, spots[5].at]).toEqual([0, 1]);
		expect(spots.map((s) => nearestSpot(spots, s.at))).toEqual([0, 1, 2, 3, 4, 5]);
		expect([-1, 0.09, 0.11, 2].map((f) => nearestSpot(spots, f))).toEqual([0, 0, 1, 5]);
	});
	it('copes with a book of one location', () => {
		const spots = new PlaceNumbers([{ size: 10 }], null).spots();
		expect(spots.map((s) => [s.at, s.place.number])).toEqual([[0, '1']]);
		expect(nearestSpot(spots, 0.7)).toBe(0);
	});
	it('gives print pages one each, with the text before and after them', () => {
		const book = [{ size: 3000 }, { size: 6000 }, { size: 6000 }, { size: 3000 }];
		const pages = printPages(list(['ix', 1], ['1', 1], ['2', 2]), sectionOf);
		const spots = new PlaceNumbers(book, pages).spots();
		expect(spots.map((s) => `${s.place.before} ${s.place.number}`)).toEqual([
			'Before page ix',
			'Page ix',
			'Page 1',
			'Page 2',
			'After page 2',
			'After page 2'
		]);
		expect(spots.slice(0, 4).map((s) => s.at * 18)).toEqual([0, 3, 6, 9]);
		expect(spots.map((s) => s.at)).toEqual(spots.map((s) => s.at).sort((a, b) => a - b));
	});
});

describe('where the words start (spec 014 D4)', () => {
	const from = (text: string, offset: number) => {
		const node = { nodeType: 3, nodeValue: text };
		const range = {
			startContainer: node,
			startOffset: offset,
			setStart: (_: unknown, n: number) => (range.startOffset = n),
			collapse: () => {}
		};
		sentenceStart(range as unknown as Range);
		return text.slice(range.startOffset);
	};
	it('moves to the next sentence, else the next word, else stays', () => {
		expect(from('He went out. “Why?” she said.', 4)).toBe('“Why?” she said.');
		expect(from('the long road to town', 6)).toBe('road to town');
		expect(from('the long road', 4)).toBe('long road');
		expect(from('the long road', 10)).toBe('oad');
		expect(from('All of it.', 0)).toBe('All of it.');
	});
});
