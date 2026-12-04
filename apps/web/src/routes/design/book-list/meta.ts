import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'book-list',
	title: 'Book list',
	kind: 'component',
	order: 456,
	rationale:
		'The Books shelf as a list: a small cover, title, author and read status in one row, about a third of the grid’s height. One link per book (spec 011).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion.'],
		II: ['pass', 'Same order as the grid.'],
		III: ['pass', 'One line per book.'],
		IV: ['pass', 'Read status on every row.'],
		V: ['pass', 'No ratings or counts.'],
		VI: ['pass', 'Titles and authors only.']
	})
};
