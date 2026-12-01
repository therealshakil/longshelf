import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'writer-more',
	title: 'Writer page, lower half',
	kind: 'component',
	order: 425,
	rationale:
		'On a public library, below the books here: works not here yet with a plain reason, life and places, related writers in the library and beyond it, and where to read more. A part with nothing found is left out.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Lists and links; no counts or rankings.'],
		II: ['pass', 'Same order on every writer: not here, places, related, read more.'],
		III: ['pass', 'Every outside link names where it goes and that it leaves the site.'],
		IV: ['n/a', 'Nothing to remember.'],
		V: ['pass', 'No store links; reasons are facts, not sales.'],
		VI: ['pass', '“Free in the US by 2030”.']
	})
};
