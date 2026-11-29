import { describe, expect, it } from 'vitest';
import { agoLabel, publicationLine, restingNote } from './format.ts';

describe('publicationLine (spec 006 T027)', () => {
	it('shows both years when the work is older than the edition', () => {
		expect(publicationLine({ firstYear: '1813', pubYear: '2003', formats: ['EPUB'] })).toBe(
			'First published 1813 · This edition 2003 · English · EPUB'
		);
	});

	it('shows one year when they match or the first year is unknown', () => {
		expect(publicationLine({ firstYear: '1818', pubYear: '1818', formats: ['EPUB'] })).toBe(
			'Published 1818 · English · EPUB'
		);
		expect(publicationLine({ pubYear: '2003', formats: ['EPUB', 'PDF'] })).toBe(
			'Published 2003 · English · EPUB, PDF'
		);
	});

	it('shows the first year alone when Calibre has no date', () => {
		expect(publicationLine({ firstYear: '1813', formats: ['EPUB'] })).toBe(
			'First published 1813 · English · EPUB'
		);
		expect(publicationLine({ formats: ['EPUB'] })).toBe('English · EPUB');
	});
});

describe('Settings wording (spec 006 T030)', () => {
	const now = new Date('2026-11-29T12:00:00Z');
	it('says how long ago lookups last ran', () => {
		expect(agoLabel('2026-11-29T11:59:40Z', now)).toBe('just now');
		expect(agoLabel('2026-11-29T11:50:00Z', now)).toBe('10 minutes ago');
		expect(agoLabel('2026-11-29T11:00:00Z', now)).toBe('1 hour ago');
		expect(agoLabel('2026-11-27T12:00:00Z', now)).toBe('2 days ago');
	});

	it('names resting sources calmly', () => {
		expect(restingNote([])).toBeNull();
		expect(restingNote(['wikidata'])).toBe(
			'Wikidata isn’t answering just now. It’ll try again later.'
		);
		expect(restingNote(['wikidata', 'commons'])).toBe(
			'Wikidata and Wikimedia Commons aren’t answering just now. It’ll try again later.'
		);
	});
});
