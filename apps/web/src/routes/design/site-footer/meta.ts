import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'site-footer',
	title: 'Site footer',
	kind: 'component',
	order: 475,
	rationale:
		'One sentence that credits Longshelf and says how to run one, then one row of plain links; a public library’s row includes its takedown and OPDS feed pages. The private one shows the credit, Storage and the source code. Not shown in the reader.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Nothing moves; it sits at the end of the page.'],
		II: ['pass', 'The same place and links on every page.'],
		III: ['pass', 'One credit sentence and five links at most.'],
		IV: ['pass', 'Each link is at least 44px tall.'],
		V: ['pass', 'No badge, no social icons.'],
		VI: ['pass', 'A plain sentence, not “Powered by”.']
	})
};
