import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

/** The Library moved to `/` (spec 011 FR-001); old links keep their tab. */
export const load: PageLoad = ({ url }) => {
	redirect(308, `/${url.search}`);
};
