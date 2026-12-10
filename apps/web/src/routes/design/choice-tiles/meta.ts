import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'choice-tiles',
	title: 'Choice tiles',
	kind: 'component',
	order: 301,
	rationale:
		'A choice you can see before you make it: each tile shows what it does, an "Aa" in its font or a swatch of its theme, above its name. Three across, so six fonts take two rows. It is a real radio group, so arrow keys move between tiles and screen readers announce the choice.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion; the border changes instantly.'],
		II: ['pass', 'One tile for fonts and themes alike.'],
		III: ['pass', 'Six choices at most, in two rows.'],
		IV: ['pass', 'Your choice stays selected.'],
		V: ['pass', 'No defaults pushed.'],
		VI: ['pass', 'Each tile names its choice in plain words.']
	})
};
