import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'back-to-top',
	title: 'Back to top',
	kind: 'component',
	order: 458,
	rationale:
		'A round button in the corner once the tabs have scrolled away. It returns to the tabs, not the top of the page, and puts focus on the chosen tab (spec 011).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Appears without animation.'],
		II: ['pass', 'Always bottom right.'],
		III: ['pass', 'One button, one job.'],
		IV: ['pass', 'Focus lands on the chosen tab.'],
		V: ['pass', 'No badge.'],
		VI: ['pass', 'Named “Back to the top of the books”.']
	})
};
