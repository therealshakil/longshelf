import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'search-combobox',
	title: 'Search combobox',
	kind: 'component',
	order: 265,
	rationale:
		'Rich header autocomplete (spec 012, approved mock design-mocks/search-autocomplete.html). Stays quiet below two characters, opens a wide Raised Paper popover on desktop and a full-screen search sheet on phones, and lists matching Writers then Books with portraits, covers, reading progress and offline status.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Quiet below two characters; no motion; instant state changes.'],
		II: ['pass', 'Fixed group order (Writers then Books) and a single clear control.'],
		III: ['pass', 'At most 3 writers and 5 books, plus one link to all results.'],
		IV: ['pass', 'Active choice tinted in Oxblood Wash; visible focus ring on the input.'],
		V: ['pass', 'No unsolicited suggestions on empty focus, no counts on closed search.'],
		VI: ['pass', 'Plain headings (“Writers”, “Books”), plain offline and empty wording.']
	})
};
