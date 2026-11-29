import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'download-button',
	title: 'Download button',
	kind: 'component',
	order: 335,
	rationale:
		'Keeps a book on this device for reading offline (spec 004 US1). Since spec 006, one quiet round icon beside Continue reading, like music apps: an outline arrow; a ring that follows the download, with a stop square; a filled tick once kept, whose menu shows the size and removes it; a small oxblood dot when a newer copy is ready; offline, a greyed cloud. Approved mock design-mocks/offline-mode.html section 1 (owner, 2026-11-28).',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'An icon, not a second button; the ring moves only with real progress.'],
		II: ['pass', 'Always beside Continue reading.'],
		III: ['pass', 'One action per state.'],
		IV: ['pass', 'Says when a copy is on this device and opens offline.'],
		V: ['pass', 'Stop at any time; nothing half-saved; one tap never removes.'],
		VI: ['pass', '“Not enough space on this device. It needs 9.1 MB.”']
	})
};
