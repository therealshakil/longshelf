import { describe, expect, it } from 'vitest';
import { infoAttribute, infoFromVars, INFO_PLACEHOLDER, NO_INFO, parseInfo } from './info.ts';

/** What the browser does with an attribute value: decode the entities. */
const decode = (s: string) =>
	s
		.replaceAll('&quot;', '"')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&amp;', '&');

describe('library info (spec 008 FR-013)', () => {
	it('carries the settings from the Worker to the page', () => {
		const info = infoFromVars({
			LIBRARY_NAME: 'Longshelf Diaspora',
			LIBRARY_TAGLINE: 'Writers of African descent, in the public domain',
			TAKEDOWN_CONTACT: 'takedown@longshelf.org'
		});
		expect(parseInfo(decode(infoAttribute(info)))).toEqual(info);
	});

	it('keeps quotes and angle brackets out of the markup', () => {
		const attr = infoAttribute({ name: 'A "quoted" <b>name</b> & co', tagline: '', takedown: '' });
		expect(attr).not.toMatch(/["<>]/);
		expect(parseInfo(decode(attr)).name).toBe('A "quoted" <b>name</b> & co');
	});

	it("falls back to the app's own name when nothing is set or the tag wasn't filled in", () => {
		expect(infoFromVars({})).toEqual(NO_INFO);
		expect(parseInfo(INFO_PLACEHOLDER)).toEqual(NO_INFO);
		expect(parseInfo(null)).toEqual(NO_INFO);
		expect(parseInfo('{not json')).toEqual(NO_INFO);
	});
});
