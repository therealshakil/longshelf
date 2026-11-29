/**
 * The lookups Worker (spec 006, DR-0013): runs every 5 minutes, has no routes, and shares the
 * app's D1 and R2. The app's SvelteKit adapter can't take a scheduled handler, so this is its
 * own small Worker (research R1). Deployed with `wrangler deploy -c wrangler.lookups.jsonc`.
 */
import { runLookups } from './src/lib/server/lookups/run.ts';
import pkg from './package.json' with { type: 'json' };

interface LookupsEnv {
	DB: D1Database;
	BUCKET: R2Bucket;
	/** Where a source can reach the deployment's owner; the repository URL by default. */
	LOOKUPS_CONTACT: string;
}

export default {
	async scheduled(_controller: ScheduledController, env: LookupsEnv, ctx: ExecutionContext) {
		ctx.waitUntil(
			runLookups({
				db: env.DB,
				bucket: env.BUCKET,
				contact: env.LOOKUPS_CONTACT,
				version: pkg.version
			})
		);
	}
};
