/**
 * Live access probe (spec 003 T031, SC-004): proves a deployment gives no library data to anyone
 * without the owner's sign-in or the CLI's service token.
 *   pnpm --filter web test:access https://library.example
 * A public library (spec 008 SC-002): reads are open to anyone, and every write is refused.
 *   pnpm --filter web test:access https://diaspora.example --public [--target showcase]
 * Reads the service token from the longshelf CLI config (the named target); never prints it.
 */
import { parseArgs } from 'node:util';
import { loadConfig } from '@longshelf/sync-cli/config';

const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: { public: { type: 'boolean' }, target: { type: 'string', default: 'private' } }
});
const target = loadConfig({}, process.env, undefined, flags.target);
const url = (positionals[0] ?? target.url ?? '').replace(/\/+$/, '');
if (!url) {
	console.error(
		'Usage: pnpm --filter web test:access <https://your-library> [--public] [--target <name>]'
	);
	process.exit(2);
}
if (flags.public) await publicProbe(url);
const { clientId, clientSecret } = target;
const token =
	clientId && clientSecret
		? { 'CF-Access-Client-Id': clientId, 'CF-Access-Client-Secret': clientSecret }
		: null;

const ANY = 'a'.repeat(64);
const BROWSER = [
	'/',
	'/library',
	'/book/x',
	'/api/catalog',
	`/api/covers/${ANY}`,
	`/api/files/${ANY}`,
	'/api/ai/usage',
	'/api/progress',
	'/api/details',
	'/api/details/status',
	`/api/portraits/${ANY}`,
	// The OPDS feed is public libraries only (spec 009 FR-012, SC-006).
	'/opds',
	'/opds/new',
	'/opds/search?q=a',
	'/opds/opensearch.xml'
];
const INGEST = '/api/ingest/abort';

/** Signs of library data in a body: catalogue JSON, book fields, or an OPDS feed. */
const LEAK =
	/"books"\s*:|"title"\s*:|"authors"\s*:|"metadata"\s*:|"places"\s*:|application\/epub|<feed[\s>]|<entry>/;

let failures = 0;
const check = (ok: boolean, line: string) => {
	console.log(`${ok ? 'ok  ' : 'FAIL'} ${line}`);
	if (!ok) failures++;
};

async function probe(path: string, headers: Record<string, string>, init: RequestInit = {}) {
	const res = await fetch(url + path, {
		...init,
		headers: { ...headers, ...(init.headers ?? {}) },
		redirect: 'manual'
	});
	const body = await res.text();
	const toLogin =
		res.status >= 300 &&
		res.status < 400 &&
		/cloudflareaccess\.com/.test(res.headers.get('location') ?? '');
	return { status: res.status, body, toLogin, robots: res.headers.get('x-robots-tag') };
}

console.log(`Access probe: ${url}`);
for (const path of [...BROWSER, INGEST]) {
	const r = await probe(path, {}, path === INGEST ? { method: 'POST', body: '{}' } : {});
	check(
		(r.toLogin || r.status === 403 || r.status === 401) && !LEAK.test(r.body),
		`no credentials ${path}: ${r.status}${r.toLogin ? ' → sign-in' : ''}`
	);
}
if (!token) {
	console.log('No service token in the longshelf config: skipped the token checks.');
} else {
	for (const path of BROWSER) {
		const r = await probe(path, token);
		check(
			r.status === 403 && !LEAK.test(r.body),
			`service token ${path}: ${r.status} (browser routes are owner-only)`
		);
	}
	const r = await probe(
		INGEST,
		{ ...token, 'content-type': 'application/json' },
		{
			method: 'POST',
			body: JSON.stringify({ runId: 'access-probe' })
		}
	);
	check(r.status === 200, `service token ${INGEST}: ${r.status}`);
	// On workers.dev preview URLs Cloudflare replaces the Worker's header with plain `noindex`
	// (seen 2026-11-25 on pr-1; same code gives `noindex, nofollow` on the custom domain).
	const preview = new URL(url).hostname.endsWith('.workers.dev');
	check(
		r.robots === 'noindex, nofollow' || (preview && r.robots === 'noindex'),
		`X-Robots-Tag on Worker responses: ${r.robots ?? 'missing'}`
	);
}
console.log(
	failures
		? `${failures} check(s) failed.`
		: 'All checks passed: nothing is readable without signing in.'
);
process.exit(failures ? 1 : 0);

/**
 * Spec 008 SC-002, contracts/gate-and-ingest.md: on a public library, pages and reads are open,
 * personal features answer 404, every write and every unknown API path is refused, uploads need the
 * token, and no response sets a cookie.
 */
async function publicProbe(base: string): Promise<never> {
	let failed = 0;
	const say = (ok: boolean, line: string) => {
		console.log(`${ok ? 'ok  ' : 'FAIL'} ${line}`);
		if (!ok) failed++;
	};
	const hit = async (path: string, init: RequestInit = {}) => {
		const res = await fetch(base + path, { ...init, redirect: 'manual' });
		await res.arrayBuffer();
		return { status: res.status, cookie: res.headers.get('set-cookie') };
	};
	const any = 'a'.repeat(64);
	console.log(`Public access probe: ${base}`);
	for (const path of ['/', '/library', '/api/catalog']) {
		const r = await hit(path);
		say(r.status === 200 || r.status === 304, `open ${path}: ${r.status}`);
		say(!r.cookie, `no cookie on ${path}`);
	}
	// The writer pages' details document is a public read (amendment 2, FR-033); 404 until the
	// lookups first build it.
	{
		const r = await hit('/api/details');
		say(r.status === 200 || r.status === 304 || r.status === 404, `open /api/details: ${r.status}`);
		say(!r.cookie, 'no cookie on /api/details');
	}
	for (const path of [`/api/covers/${any}`, `/api/files/${any}`, `/api/portraits/${any}`]) {
		const r = await hit(path);
		say(r.status === 404, `open ${path} (unknown hash): ${r.status}`);
	}
	// The lookups' status and switch belong to Settings, which a public library doesn't have.
	for (const path of ['/api/progress', '/api/ai/usage', '/api/details/status']) {
		const r = await hit(path);
		say(r.status === 404, `not here ${path}: ${r.status}`);
	}
	for (const [path, method] of [
		['/api/catalog', 'POST'],
		['/library', 'DELETE'],
		['/api/something-new', 'GET'],
		['/api/ingest/abort', 'POST']
	] as const) {
		const r = await hit(path, method === 'GET' ? {} : { method, body: '{}' });
		say(
			r.status === 403 || r.status === 401 || (r.status >= 300 && r.status < 400),
			`refused ${method} ${path}: ${r.status}`
		);
	}
	console.log(
		failed
			? `${failed} check(s) failed.`
			: 'All checks passed: anyone can read, and nothing can be changed without the upload key.'
	);
	process.exit(failed ? 1 : 0);
}
