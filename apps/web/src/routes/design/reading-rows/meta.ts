import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'reading-rows',
	title: 'Reading rows',
	kind: 'component',
	order: 305,
	rationale:
		'The books in progress at the top of the Library: a small cover, title, author and one bar. A grey tick marks the other device’s place when it differs. Three show, then “N more” (spec 011).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion; the bar is still.'],
		II: ['pass', 'Always first on the page.'],
		III: ['pass', 'Three rows until asked for more.'],
		IV: ['pass', 'Each row says where you are, in words for screen readers.'],
		V: ['pass', 'No streaks or nudges.'],
		VI: ['pass', 'Titles and authors only.']
	})
};
