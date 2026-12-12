import { describe, expect, it } from 'vitest';
import { DEFAULTS, parseSettings, measurePx, SIZES, stepSize } from './settings.ts';

describe('reader settings', () => {
	it('falls back to defaults for missing or broken storage', () => {
		expect(parseSettings(null)).toEqual(DEFAULTS);
		expect(parseSettings('{not json')).toEqual(DEFAULTS);
	});
	it('has the spec 010 defaults', () => {
		expect(DEFAULTS).toEqual({
			size: 20,
			font: 'literata',
			spacing: 'normal',
			margins: 'medium',
			page: 'pages',
			theme: 'system',
			weight: 'regular',
			letters: 'normal',
			justify: false,
			ownFonts: false,
			placeNumber: false
		});
	});
	it('keeps valid values and replaces invalid ones', () => {
		const s = parseSettings(
			JSON.stringify({ size: 24, font: 'garamond', theme: 'neon', page: 'scroll', weight: 'heavy' })
		);
		expect(s).toEqual({ ...DEFAULTS, size: 24, font: 'garamond', page: 'scroll' });
	});
	it('accepts every font, weight and letter spacing', () => {
		for (const font of ['literata', 'source', 'garamond', 'gentium', 'atkinson', 'dyslexic'])
			expect(parseSettings(JSON.stringify({ font })).font).toBe(font);
		for (const weight of ['regular', 'medium', 'bold'])
			expect(parseSettings(JSON.stringify({ weight })).weight).toBe(weight);
		for (const letters of ['normal', 'wider', 'widest'])
			expect(parseSettings(JSON.stringify({ letters })).letters).toBe(letters);
	});
	it('reads the switches only as booleans', () => {
		expect(
			parseSettings(JSON.stringify({ justify: true, ownFonts: true, placeNumber: true }))
		).toMatchObject({
			justify: true,
			ownFonts: true,
			placeNumber: true
		});
		expect(
			parseSettings(JSON.stringify({ justify: 'yes', ownFonts: 1, placeNumber: 'on' }))
		).toMatchObject({
			justify: false,
			ownFonts: false,
			placeNumber: false
		});
	});
	it('maps a saved size index from before spec 010 to its pixels', () => {
		const old = [15, 16, 18, 20, 22, 24, 28];
		old.forEach((px, i) => expect(parseSettings(JSON.stringify({ size: i })).size).toBe(px));
	});
	it('keeps a device without spec 010 settings looking the same', () => {
		const s = parseSettings(
			JSON.stringify({
				size: 3,
				font: 'atkinson',
				spacing: 'loose',
				margins: 'wide',
				page: 'scroll',
				theme: 'night'
			})
		);
		expect(s).toEqual({
			...DEFAULTS,
			size: 20,
			font: 'atkinson',
			spacing: 'loose',
			margins: 'wide',
			page: 'scroll',
			theme: 'night'
		});
	});
	it('rejects sizes that are neither a step nor an old index', () => {
		for (const size of [7, 13, 21, 33, 99, -1, 2.5, '20'])
			expect(parseSettings(JSON.stringify({ size })).size).toBe(DEFAULTS.size);
	});
});

describe('sizes', () => {
	it('offers at least 12 steps from 14 to 32 px, with 20 kept', () => {
		expect(SIZES.length).toBeGreaterThanOrEqual(12);
		expect(SIZES[0]).toBe(14);
		expect(SIZES.at(-1)).toBe(32);
		expect(SIZES).toContain(20);
	});
	it('steps up and down and stops at the ends', () => {
		expect(stepSize(20, 1)).toBe(22);
		expect(stepSize(20, -1)).toBe(19);
		expect(stepSize(14, -1)).toBe(14);
		expect(stepSize(32, 1)).toBe(32);
	});
});

describe('measurePx', () => {
	it('keeps the same line length as text grows', () => {
		const at = (size: number) => measurePx({ size, margins: 'medium' }) / size;
		expect(at(16)).toBeCloseTo(at(24), 0);
		expect(measurePx({ size: 20, margins: 'medium' })).toBe(570);
		expect(measurePx({ size: 20, margins: 'wide' })).toBeLessThan(570);
	});
	it('scales with the root size', () => {
		expect(measurePx({ size: 20, margins: 'medium' }, 32)).toBe(1140);
	});
});
