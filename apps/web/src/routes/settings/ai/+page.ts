import { error } from '@sveltejs/kit';
import { IS_PUBLIC } from '#lib/library/index.ts';
import type { PageLoad } from './$types';

/** A public library has no AI and no author details to switch (spec 008 FR-008, FR-009). */
export const load: PageLoad = () => {
	if (IS_PUBLIC) error(404, 'Not found');
};
