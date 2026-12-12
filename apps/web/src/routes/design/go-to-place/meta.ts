import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'go-to-place',
	title: 'Go to',
	kind: 'component',
	order: 341,
	rationale:
		'A small box above the place line, for going to a page or a location. It never dims the page. After a jump, the bar offers the way back.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion.'],
		II: ['pass', 'Always opens from the place line.'],
		III: ['pass', 'One field, one button.'],
		IV: ['pass', 'Shows the total; the bar remembers where you were.'],
		V: ['pass', 'Escape or a tap away closes it, and nothing moves.'],
		VI: ['pass', '“Go to page” only where the pages are the print edition’s.']
	})
};
