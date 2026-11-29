import { json } from '@sveltejs/kit';
import { EnabledRequestSchema } from '@longshelf/shared/details';
import { body, guarded, mirrorStore } from '#lib/server/mirror/http.ts';
import { setEnabled } from '#lib/server/lookups/serve.ts';
import type { RequestHandler } from './$types';

/** The author service's switch; off removes what it fetched (spec 006 FR-010). */
export const PUT: RequestHandler = ({ request }) =>
	guarded(async () => {
		const { enabled } = await body(request, EnabledRequestSchema);
		return json(await setEnabled(mirrorStore(), enabled));
	});
