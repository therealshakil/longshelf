import { describe, expect, it } from 'vitest';
import {
	allowed,
	decide,
	notHere,
	publicReadingFrom,
	refusal
} from '../../src/lib/server/mirror/gate.ts';

const owner = { kind: 'owner', email: 'owner@example.com' } as const;
const cli = { kind: 'cli' } as const;

describe('gate', () => {
	it('refuses everything without an identity (FR-015)', () => {
		for (const path of [
			'/',
			'/library',
			'/api/catalog',
			'/api/files/x',
			'/api/progress',
			'/api/ingest/plan'
		])
			expect(allowed(path, null, false)).toBe(false);
	});

	it('lets the owner browse but not ingest, and the CLI ingest but not browse (FR-017)', () => {
		expect(allowed('/library', owner, false)).toBe(true);
		expect(allowed('/api/ingest/plan', owner, false)).toBe(false);
		expect(allowed('/api/ingest/plan', cli, false)).toBe(true);
		expect(allowed('/api/catalog', cli, false)).toBe(false);
		expect(allowed('/api/progress', owner, false)).toBe(true);
		expect(allowed('/api/progress', cli, false)).toBe(false);
	});

	it('allows anything in a local run', () => {
		expect(allowed('/api/ingest/plan', null, true)).toBe(true);
	});

	it('refuses with plain text and noindex (FR-018)', async () => {
		const r = refusal();
		expect(r.status).toBe(403);
		expect(r.headers.get('x-robots-tag')).toBe('noindex, nofollow');
		expect(await r.text()).not.toMatch(/[{}]/);
		expect(notHere().status).toBe(404);
	});
});

describe('gate, public library (spec 008 contracts/gate-and-ingest.md)', () => {
	const pub = (path: string, method = 'GET', who: typeof owner | typeof cli | null = null) =>
		decide(path, method, who, false, true);

	it('opens pages, the catalogue, covers and files to anyone (FR-004)', () => {
		for (const path of [
			'/',
			'/library',
			'/book/abc',
			'/read/abc',
			'/about',
			'/api/catalog',
			'/api/catalog/0123abc',
			'/api/covers/0123abc',
			'/api/files/0123abc'
		])
			expect(pub(path)).toBe('allow');
		expect(pub('/api/files/0123abc', 'HEAD')).toBe('allow');
	});

	it('opens the OPDS feed to anyone, for reads only (spec 009 FR-002, FR-003)', () => {
		for (const path of [
			'/opds',
			'/opds/new',
			'/opds/authors/12',
			'/opds/search?q=war',
			'/opds/opensearch.xml'
		]) {
			expect(pub(path)).toBe('allow');
			expect(pub(path, 'HEAD')).toBe('allow');
			expect(pub(path, 'POST')).toBe('refuse');
		}
	});

	it('leaves the private library’s rules for /opds as they are (spec 009 FR-012)', () => {
		expect(decide('/opds', 'GET', null, false, false)).toBe('refuse');
		expect(decide('/opds', 'GET', cli, false, false)).toBe('refuse');
	});

	it('keeps uploads for the CLI token only (FR-005)', () => {
		expect(pub('/api/ingest/plan', 'POST')).toBe('refuse');
		expect(pub('/api/ingest/plan', 'POST', owner)).toBe('refuse');
		expect(pub('/api/ingest/plan', 'POST', cli)).toBe('allow');
	});

	it('answers 404 for personal features (FR-008, FR-009)', () => {
		for (const path of [
			'/api/progress',
			'/api/ai/usage',
			'/api/details/status',
			'/api/details/enabled'
		])
			expect(pub(path)).toBe('not-found');
		expect(pub('/api/details/enabled', 'PUT', owner)).toBe('not-found');
	});

	it('opens the details document and portraits for the writer pages (amendment 2, A2-7)', () => {
		expect(pub('/api/details')).toBe('allow');
		expect(pub('/api/details', 'HEAD')).toBe('allow');
		expect(pub('/api/portraits/0123abc')).toBe('allow');
		expect(pub('/api/details', 'PUT')).toBe('refuse');
		expect(pub('/api/details/anything-else')).toBe('not-found');
	});

	it('refuses writes and any other API path (fail closed)', () => {
		expect(pub('/api/catalog', 'POST')).toBe('refuse');
		expect(pub('/library', 'DELETE')).toBe('refuse');
		expect(pub('/api/something-new')).toBe('refuse');
		expect(pub('/api/catalogue-export')).toBe('refuse');
	});

	it('opens reading only for the exact setting "1"', () => {
		expect(publicReadingFrom('1')).toBe(true);
		for (const v of [undefined, '', '0', 'true', 'yes', 1, true])
			expect(publicReadingFrom(v)).toBe(false);
		// With the setting off, the private rules hold: nothing without an identity.
		expect(decide('/library', 'GET', null, false, publicReadingFrom('true'))).toBe('refuse');
	});

	it('applies the public rules to local runs too, except seeding uploads', () => {
		expect(decide('/api/progress', 'GET', null, true, true)).toBe('not-found');
		expect(decide('/api/something-new', 'GET', null, true, true)).toBe('refuse');
		expect(decide('/api/ingest/plan', 'POST', null, true, true)).toBe('allow');
	});
});
