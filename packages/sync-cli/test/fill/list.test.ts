import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCsv, readFillList, refFromUrl } from '../../src/fill/list.ts';

const LIST = join(import.meta.dirname, '../../../../docs/showcase/first-release.csv');

describe('parseCsv', () => {
	it('handles quotes, doubled quotes and commas inside a field', () => {
		expect(parseCsv('a,b\n"x, y","say ""hi"""\n')).toEqual([
			['a', 'b'],
			['x, y', 'say "hi"']
		]);
	});
});

describe('refFromUrl', () => {
	it("reads each source's own name for a book", () => {
		expect(refFromUrl('standardebooks', 'https://standardebooks.org/ebooks/claude-mckay')).toBe(
			'claude-mckay'
		);
		expect(refFromUrl('gutenberg', 'https://www.gutenberg.org/ebooks/1452')).toBe('1452');
		expect(
			refFromUrl(
				'docsouth',
				'https://web.archive.org/web/2026/https://docsouth.unc.edu/neh/brownbox/menu.html'
			)
		).toBe('neh/brownbox');
		expect(refFromUrl('gutenberg', 'https://example.org/1452')).toBeNull();
	});
});

describe('readFillList (the real first-release list)', () => {
	const { items, unreadable } = readFillList(LIST);

	it('reads all 450 first-batch books and nothing from the later scans', () => {
		expect(items).toHaveLength(450);
		expect(unreadable).toEqual([]);
		expect(items.filter((i) => i.kind === 'standardebooks')).toHaveLength(49);
		expect(items.filter((i) => i.kind === 'docsouth')).toHaveLength(34);
		expect(items.filter((i) => i.kind === 'gutenberg')).toHaveLength(367);
	});

	it('keeps titles with commas and quotes whole', () => {
		const truth = items.find((i) => i.ref === 'neh/truth75');
		expect(truth?.title).toContain('Drawn from Her "Book of Life"');
		expect(items.find((i) => i.ref === '1452')?.author).toBe('Sol Plaatje');
	});
});
