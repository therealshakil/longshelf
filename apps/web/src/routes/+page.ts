import { library, statusesFor } from '#lib/library/index.ts';
import { ALSO_READING_MAX } from '@longshelf/shared/library';
import { loadGenreShelves } from '#lib/ai/genres.ts';
import { loadSuggestions } from '#lib/ai/suggestions.ts';
import type { PageLoad } from './$types';

/** The Library is home (spec 011): what you're reading, then every tab. */
export const load: PageLoad = async ({ fetch, parent }) => {
	const { ai } = await parent();
	const [current, also, authors, collections, genres, periodicals, all, readNext] =
		await Promise.all([
			library.current(),
			library.alsoReading(ALSO_READING_MAX),
			library.authors(),
			library.shelves('collection'),
			ai ? loadGenreShelves(fetch) : library.shelves('genre'),
			library.periodicals(),
			library.allBooks(),
			ai ? loadSuggestions(fetch, '/api/ai/read-next') : []
		]);
	const statuses = await statusesFor(all);
	const inCollection = new Set(
		all.filter((b) => b.collection || b.collections?.length).map((b) => b.id)
	);
	return {
		reading: current ? [current, ...also] : also,
		authors,
		collections,
		noCollection: all.length - inCollection.size,
		genres,
		ai,
		periodicals,
		all,
		statuses,
		readNext
	};
};
