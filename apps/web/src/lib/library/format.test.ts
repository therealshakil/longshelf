import { describe, expect, it } from 'vitest';
import {
	agoLabel,
	curlyQuotes,
	languageTag,
	publicationLine,
	restingNote,
	voiceRelation
} from './format.ts';

describe('publicationLine (spec 007 T027)', () => {
	it('shows both years when the work is older than the edition', () => {
		expect(
			publicationLine({ firstYear: '1813', pubYear: '2003', language: 'eng', formats: ['EPUB'] })
		).toBe('First published 1813 · This edition 2003 · English · EPUB');
	});

	it('shows one year when they match or the first year is unknown', () => {
		expect(
			publicationLine({ firstYear: '1818', pubYear: '1818', language: 'eng', formats: ['EPUB'] })
		).toBe('Published 1818 · English · EPUB');
		expect(publicationLine({ pubYear: '2003', language: 'eng', formats: ['EPUB', 'PDF'] })).toBe(
			'Published 2003 · English · EPUB, PDF'
		);
	});

	it('shows the first year alone when Calibre has no date', () => {
		expect(publicationLine({ firstYear: '1813', language: 'eng', formats: ['EPUB'] })).toBe(
			'First published 1813 · English · EPUB'
		);
		expect(publicationLine({ language: 'eng', formats: ['EPUB'] })).toBe('English · EPUB');
	});
});

describe('Settings wording (spec 007 T030)', () => {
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

describe('spec 008 amendment 5: years on public books', () => {
	const src = { kind: 'gutenberg', id: '11089' };
	it('calls a public edition’s date its edition, not its publication (FR-054)', () => {
		expect(
			publicationLine({ pubYear: '2004', language: 'eng', formats: ['EPUB'], source: src })
		).toBe('This edition 2004 · English · EPUB');
		expect(
			publicationLine({
				firstYear: '1915',
				pubYear: '2004',
				language: 'eng',
				formats: ['EPUB'],
				source: src
			})
		).toBe('First published 1915 · This edition 2004 · English · EPUB');
		expect(
			publicationLine({
				firstYear: '1829',
				pubYear: '1829',
				language: 'eng',
				formats: ['EPUB'],
				source: src
			})
		).toBe('Published 1829 · English · EPUB');
	});
});

describe('voiceRelation (spec 008 FR-045)', () => {
	it('dates a preface, signed when it came before the book', () => {
		expect(voiceRelation({ kind: 'preface', year: 1874 }, '1875')).toBe('Preface, signed 1874');
		expect(voiceRelation({ kind: 'preface', year: 1915 }, '1915')).toBe('Preface, 1915');
		expect(voiceRelation({ kind: 'preface', year: 1919 }, undefined)).toBe('Preface, 1919');
	});

	it('says how long after the book a writer wrote', () => {
		expect(voiceRelation({ kind: 'review', year: 1900 }, '1900')).toBe(
			'Review, written in 1900, the year the book appeared'
		);
		expect(voiceRelation({ kind: 'notice', year: 1901 }, '1900')).toBe(
			'Notice, written in 1901, a year after the book appeared'
		);
		expect(voiceRelation({ kind: 'history', year: 1921 }, '1900')).toBe(
			'Literary history, written in 1921, 21 years after the book appeared'
		);
		expect(voiceRelation({ kind: 'history', year: 1921 }, '1829')).toBe(
			'Literary history, written in 1921, 92 years after the book appeared, looking back'
		);
	});

	it('leaves the gap out with no first year, never using an edition year', () => {
		expect(voiceRelation({ kind: 'essay', year: 1919 }, undefined)).toBe('Essay, written in 1919');
	});
});

describe('curlyQuotes (spec 008 amendment 5, display only)', () => {
	it('opens and closes double quotes around a title', () => {
		expect(curlyQuotes('a volume entitled, "The Souls of Black Folk." The')).toBe(
			'a volume entitled, “The Souls of Black Folk.” The'
		);
	});
	it('turns apostrophes and single quotes the right way', () => {
		expect(curlyQuotes("the World's Work, 'the Age'")).toBe('the World’s Work, ‘the Age’');
		expect(curlyQuotes('"\'Tis so," he said')).toBe('“‘Tis so,” he said');
	});
	it('leaves curly quotes and plain text alone', () => {
		expect(curlyQuotes('“Iola,” is in Mrs. Harper’s vein')).toBe(
			'“Iola,” is in Mrs. Harper’s vein'
		);
	});
});

describe('publicationLine: the language is Calibre’s', () => {
	it('names the book’s own language', () => {
		expect(
			publicationLine({ pubYear: '2014', language: 'fin', formats: ['EPUB'], source: {} })
		).toBe('This edition 2014 · Finnish · EPUB');
		expect(publicationLine({ language: 'fra', formats: ['EPUB'] })).toBe('French · EPUB');
	});

	it('leaves the language out rather than guess', () => {
		expect(publicationLine({ pubYear: '2003', formats: ['EPUB'] })).toBe('Published 2003 · EPUB');
		expect(publicationLine({ language: 'und', formats: ['EPUB'] })).toBe('EPUB');
		expect(publicationLine({ language: 'zzz', formats: ['EPUB'] })).toBe('EPUB');
	});
});

describe('languageTag', () => {
	it('normalises ISO 639-2 codes to valid BCP 47 HTML lang tags', () => {
		expect(languageTag('eng')).toBe('en');
		expect(languageTag('fin')).toBe('fi');
		expect(languageTag('fre')).toBe('fr');
		expect(languageTag('fra')).toBe('fr');
		expect(languageTag('swa')).toBe('sw');
		expect(languageTag('en-GB')).toBe('en-GB');
	});

	it('returns undefined for undetermined, empty, or invalid values', () => {
		expect(languageTag(undefined)).toBeUndefined();
		expect(languageTag(null)).toBeUndefined();
		expect(languageTag('')).toBeUndefined();
		expect(languageTag('und')).toBeUndefined();
		expect(languageTag('zzz')).toBeUndefined();
		expect(languageTag('English')).toBeUndefined();
	});
});
