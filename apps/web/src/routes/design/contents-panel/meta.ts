import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'contents-panel',
	title: 'Contents',
	kind: 'component',
	order: 320,
	rationale:
		'The book’s chapters, grouped as the book groups them, opening from the left. The chapter you’re in is marked by weight and a grey tint, not colour alone. Each chapter shows the page or location it starts at, and one line says what the numbers are.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion.'],
		II: ['pass', 'Always opens from the same side.'],
		III: ['pass', 'One list.'],
		IV: ['pass', 'Marks where you are.'],
		V: ['pass', 'No progress pressure.'],
		VI: ['pass', 'The book’s own chapter names.']
	})
};
