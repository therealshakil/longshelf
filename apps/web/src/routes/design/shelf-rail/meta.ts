import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'shelf-rail',
	title: 'Shelf rail',
	kind: 'component',
	order: 457,
	rationale:
		'A rail on the right of a long list: drag along it, or tap a mark, to move between groups. Letters under Title and Author; under Recent, each year once and a mark per month. It waits until the tabs have scrolled away (spec 011).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'The bubble shows only while dragging.'],
		II: ['pass', 'Always on the right, in the same place.'],
		III: ['pass', 'Only groups that exist.'],
		IV: ['pass', 'Every mark is a link for keyboard and single taps.'],
		V: ['pass', 'No counts.'],
		VI: ['pass', 'Letters, years and month names.']
	})
};
