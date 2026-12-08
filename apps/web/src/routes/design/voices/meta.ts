import type { CatalogueMeta } from '@longshelf/shared/design/meta';
import { S } from '@longshelf/shared/design/sources';
import { checks } from '#lib/catalogue/meta-helpers.ts';

export const meta: CatalogueMeta = {
	id: 'voices',
	title: 'In its time',
	kind: 'component',
	order: 462,
	rationale:
		'Dated, credited passages from a book’s own time, after About on the book page (spec 008 amendment 5, option B of design-mocks/in-its-time.html). The first passage is open and any more wait behind one line that counts them and lists their years. Each is a figure: the quotation, then the writer, the work, its kind and how the writer stood to the book, worked out from the years. Quoted, never written; a book with none shows no section.',
	sources: [S.approvedMocks, S.wcag22],
	checks: checks({
		I: ['pass', 'Plain figures, no ornament; page height stays near the same at any count.'],
		II: ['pass', 'Same order on every book: quotation, writer, work, kind and when.'],
		III: ['pass', 'One passage open at a time; the rest wait behind one line that says how many.'],
		IV: ['n/a', 'Nothing to remember.'],
		V: ['pass', 'Every passage names its free public-domain source; never a shop.'],
		VI: ['pass', 'Plain words for time: “18 years after the book appeared”.']
	})
};
