/**
 * The public library's lookups Worker (spec 008 amendment 2, A2-1): every 5 minutes, no routes,
 * bound only to the public library's D1 and R2. Writers come from the reviewed list built by
 * `scripts/showcase-writers.ts`. Deployed by `deploy:showcase` with
 * `wrangler deploy -c wrangler.lookups-showcase.jsonc`.
 */
import { runShowcaseLookups } from './src/lib/server/lookups/showcase-run.ts';
import writers from './src/lib/server/lookups/showcase-writers.json' with { type: 'json' };
import pkg from './package.json' with { type: 'json' };

interface ShowcaseLookupsEnv {
	DB: D1Database;
	BUCKET: R2Bucket;
	LOOKUPS_CONTACT: string;
}

export default {
	async scheduled(
		_controller: ScheduledController,
		env: ShowcaseLookupsEnv,
		ctx: ExecutionContext
	) {
		ctx.waitUntil(
			runShowcaseLookups({
				db: env.DB,
				bucket: env.BUCKET,
				contact: env.LOOKUPS_CONTACT,
				version: pkg.version,
				writers
			})
		);
	}
};
