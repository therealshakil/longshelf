import { error } from '@sveltejs/kit';
import { IS_PUBLIC, library } from '#lib/library/index.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const page = await library.author(params.id);
	if (!page)
		error(
			404,
			IS_PUBLIC ? 'That writer isn’t in the library.' : 'That author isn’t in your library.'
		);
	// Related writers in the library show their portrait (spec 008 amendment 2), from the
	// details the library already holds: no extra request.
	const relatedIds = new Set(page.author.related?.flatMap((r) => r.authorId ?? []) ?? []);
	const portraits: Record<string, string> = {};
	if (relatedIds.size)
		for (const { author } of await library.authors())
			if (relatedIds.has(author.id) && author.portrait) portraits[author.id] = author.portrait.url;
	return { page, portraits };
};
