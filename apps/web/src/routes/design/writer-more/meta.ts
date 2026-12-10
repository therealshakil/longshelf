import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'writer-more',
	title: 'Writer page, lower half',
	kind: 'component',
	order: 425,
	rationale:
		'Below the books here, in both libraries (spec 008 amendment 4): notable works by year, the ones here linked with their status and the rest muted, linking to their Wikipedia article where there is one; life and places; related writers in the library and beyond it; and where to read more. A part with nothing found is left out, so a private library’s shorter details make a shorter page, not an emptier one.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Lists and links; no counts or rankings.'],
		II: [
			'pass',
			'Same order on every writer and in both libraries: works, places, related, read more.'
		],
		III: ['pass', 'Every outside link names where it goes and that it leaves the site.'],
		IV: ['n/a', 'Nothing to remember.'],
		V: ['pass', 'No store links: works link to Wikipedia, never to a shop.'],
		VI: ['pass', '“Not here yet”, and the reading status in words.']
	})
};
