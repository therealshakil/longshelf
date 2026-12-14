import { error } from '@sveltejs/kit';
import { IS_PUBLIC, library } from '#lib/library/index.ts';
import { writerParam } from '#lib/library/writer-address.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const writers = await library.authors();
	// A public library's addresses are names (spec 016 FR-001). The server sends old numbers on to
	// them; a number still opens here when the app is offline.
	const named = IS_PUBLIC && writers.find((w) => writerParam(w.author) === params.id);
	const page = await library.author(named ? named.author.id : params.id);
	if (!page) error(404, 'That writer isn’t in this library.');
	// Related writers in the library show their portrait (spec 008 amendment 2) and link to their
	// page, from the details the library already holds: no extra request.
	const relatedIds = new Set(page.author.related?.flatMap((r) => r.authorId ?? []) ?? []);
	const portraits: Record<string, string> = {};
	const addresses: Record<string, string> = {};
	for (const { author } of writers)
		if (relatedIds.has(author.id)) {
			addresses[author.id] = writerParam(author);
			if (author.portrait) portraits[author.id] = author.portrait.url;
		}
	return { page, portraits, addresses };
};
