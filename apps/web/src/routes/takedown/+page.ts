import { error } from '@sveltejs/kit';
import { IS_PUBLIC } from '#lib/library/index.ts';
import { libraryInfo } from '#lib/library/info.ts';
import type { PageLoad } from './$types';

/** Asking for a book to come down (spec 008 FR-013): public libraries with a takedown address. */
export const load: PageLoad = () => {
	if (!IS_PUBLIC || !libraryInfo().takedown) error(404, 'Not found');
};
