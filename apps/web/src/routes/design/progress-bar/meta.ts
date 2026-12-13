import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'progress-bar',
	title: 'Progress bar',
	kind: 'component',
	order: 342,
	rationale:
		'The reader’s thin bar, which you can drag. A label says where you’d land, with the first words there once you pause. The page waits until you let go.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'No motion; the label keeps one size and one spot.'],
		II: ['pass', 'Always in the same place, above the place line.'],
		III: ['pass', 'One bar, one label.'],
		IV: ['pass', 'A mark stays at your own place while you look around.'],
		V: ['pass', 'Drag up or press Escape to cancel; Back returns afterwards.'],
		VI: ['pass', 'The place it names is the place it opens.']
	})
};
