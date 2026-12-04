import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'books-shelf',
	title: 'Books shelf',
	kind: 'component',
	order: 455,
	rationale:
		'Every book on one shelf, ordered by Recent, Title or Author and shown as a grid or a list; both choices are remembered on this device. The rail and the corner button appear once the tabs scroll away (spec 011).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion; choices change the order in place.'],
		II: ['pass', 'The same shelf in every order.'],
		III: ['pass', 'One shelf, grouped, with headings.'],
		IV: ['pass', 'Order and view are kept per device.'],
		V: ['pass', 'Counts only as quiet totals.'],
		VI: ['pass', 'Plain words: Recent, Title, Author.']
	})
};
