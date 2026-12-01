import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'writers-row',
	title: 'Writers row',
	kind: 'component',
	order: 422,
	rationale:
		'On a public library’s front page, writers by face and name, most books here first, for visitors who don’t know the names yet. Scrolls sideways on phones; ten across on wide screens. Only writers with a portrait appear.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Faces and names; no counts beyond the link.'],
		II: ['pass', 'The same order every visit: most books, then surname.'],
		III: ['pass', 'One row, one link onward.'],
		IV: ['n/a', 'Nothing to remember.'],
		V: ['pass', 'No “popular” or “trending”.'],
		VI: ['pass', '“All 123 writers”.']
	})
};
