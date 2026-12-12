import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'reader-chrome',
	title: 'Reader bars',
	kind: 'component',
	order: 340,
	rationale:
		'The reader’s two thin bars. Top: back, title and chapter, Contents, text settings and bookmark. Bottom: one line, your page in the print edition or your location, and the turns left in the chapter, under a thin grey bar. “Page” is kept for real print pages (spec 013). A tap in the middle of the page, or Escape, hides both.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'The bars slide only when you tap, and not at all with reduced motion.'],
		II: ['pass', 'Same bars in every book.'],
		III: ['pass', 'Hidden while you read.'],
		IV: ['pass', 'Says where you are in words; the bar repeats it for the eye.'],
		V: ['pass', 'No minutes and no percentage; turns left is a place to stop, not a goal.'],
		VI: ['pass', 'Plain labels.']
	})
};
