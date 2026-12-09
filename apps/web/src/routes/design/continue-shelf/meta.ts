import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'continue-shelf',
	title: 'Continue reading',
	kind: 'component',
	order: 306,
	rationale:
		'A public library’s books in progress, as a shelf of covers: each cover, its place as one thin line, its title in two lines. No author and no “N more”; the shelf scrolls sideways. Kept on this device (spec 011 amendment 1).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion; the line is still.'],
		II: ['pass', 'Only there once a book is started.'],
		III: ['pass', 'One row of covers, nothing to expand.'],
		IV: ['pass', 'Each book’s link says its title, author and place.'],
		V: ['pass', 'No streaks or nudges.'],
		VI: ['pass', 'Covers and titles only.']
	})
};
