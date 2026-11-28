/**
 * Spec 006 T001 spike, throwaway: checks the lookups Worker can read D1, write R2, and stay
 * inside the Free plan's CPU per scheduled run while making 40 paced requests. Replaced in T007.
 */
interface Env {
	DB: D1Database;
	BUCKET: R2Bucket;
}

// The public-domain Penguin Classics Pride and Prejudice; the spike sends only this ISBN.
const URL_ =
	'https://openlibrary.org/search.json?isbn=9780141439518&fields=key,first_publish_year,author_key,author_name&limit=1';

export default {
	async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext) {
		ctx.waitUntil(
			(async () => {
				const books = await env.DB.prepare('SELECT COUNT(*) AS n FROM book').first<{ n: number }>();
				await env.BUCKET.put('spike/ping', 'ok');
				await env.BUCKET.delete('spike/ping');
				let ok = 0;
				for (let i = 0; i < 40; i++) {
					const res = await fetch(URL_, {
						headers: { 'User-Agent': 'Longshelf/spike (+https://github.com/therealshakil/longshelf)' }
					});
					if (res.ok && ((await res.json()) as { docs?: unknown[] }).docs?.length) ok++;
					await new Promise((r) => setTimeout(r, 1000));
				}
				console.log(JSON.stringify({ books: books?.n, r2: 'ok', fetched: ok }));
			})()
		);
	}
};
