import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'cover',
	title: 'Cover',
	kind: 'component',
	order: 215,
	rationale:
		'Every cover in the app, at a fixed 2:3 ratio. When a book has no cover, or the cover can’t load (offline, never seen), a blind-tooled leather binding in the logo’s oxblood stands in (design-mocks/cover-leather.html, option A, owner 2026-12-03): title, a short rule, the author; at small sizes, the title’s first letter. Offline, a book not on this device fades to greyscale; its words stay at full contrast (spec 006, approved mock design-mocks/offline-mode.html, owner 2026-11-28).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion; the real cover replaces the binding without moving anything.'],
		II: ['pass', 'One component wherever a cover appears.'],
		III: ['pass', 'Title and author, or one letter when small.'],
		IV: ['pass', 'Faded only when the book can’t open offline.'],
		V: [
			'pass',
			'Oxblood here is the book’s leather, not interface; it never marks state on a cover.'
		],
		VI: ['pass', 'The book’s own title, never a placeholder word.']
	})
};
