import { expect, test } from '@playwright/test';

// Spec 009 FR-012, T022: the everyday e2e build isn't a public library, so it serves no feed. The
// feed itself is tested against a local D1 (tests/unit/opds-*.test.ts) and on a real public
// library with `pnpm --filter web test:opds <url>`.
const PATHS = [
	'/opds',
	'/opds/new',
	'/opds/authors',
	'/opds/authors/1',
	'/opds/genres',
	'/opds/genres/fiction',
	'/opds/collections',
	'/opds/collections/x',
	'/opds/search?q=a',
	'/opds/opensearch.xml'
];

test('a library that isn’t public serves no feed', async ({ request }) => {
	for (const path of PATHS) {
		const res = await request.get(path);
		expect(res.status(), path).toBe(404);
		expect(await res.text(), path).not.toContain('<feed');
	}
});
