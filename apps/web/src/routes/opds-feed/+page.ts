import { error } from '@sveltejs/kit';
import { IS_PUBLIC } from '#lib/library/index.ts';
import type { PageLoad } from './$types';

/** The page about the feed (spec 009 FR-015, amendment 1): public libraries only. */
export const load: PageLoad = () => {
	if (!IS_PUBLIC) error(404, 'Not found');
};
