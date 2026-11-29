import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'author-details-settings',
	title: 'Author details settings',
	kind: 'component',
	order: 470,
	rationale:
		'How the author service is doing, in plain counts, with its switch and what it sends where. Turning it off asks first, in place, and removes what it fetched (spec 007, approved 2026-11-28).',
	sources: [S.approvedMocks, S.wcag22, S.coga],
	checks: checks({
		I: ['pass', 'Counts and a time, no progress bar.'],
		II: ['pass', 'Always at the foot of Settings.'],
		III: ['pass', 'One switch, one question when turning off.'],
		IV: ['pass', 'The service runs by itself; nothing asks the owner to act.'],
		V: ['pass', 'Keep on is as easy as Turn off, and it can be turned on again any time.'],
		VI: ['pass', '“Wikidata isn’t answering just now. It’ll try again later.”']
	})
};
