/**
 * Live probe for `https://longshelf.org/` (spec 017 SC-003, SC-005, T019).
 *   node apps/site/scripts/test-live.ts https://longshelf.org
 * Checks `/`, `/nonexistent` (HTTP 404 with link back to `/`), shared favicons, `og-image.png`,
 * `robots.txt`, `sitemap.xml`, and every outbound `https://` link on `/` (including public
 * reachability of `https://github.com/therealshakil/longshelf`).
 */
export {};

const base = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!base) {
	console.error('Usage: node apps/site/scripts/test-live.ts <https://longshelf.org>');
	process.exit(2);
}

const UA = 'longshelf-site-probe/1.0 (+https://longshelf.org/)';
const problems: string[] = [];

async function check(url: string, expectedStatus: number, label = url): Promise<Response | null> {
	try {
		const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
		if (res.status !== expectedStatus) {
			problems.push(`${label}: expected ${expectedStatus}, got ${res.status}`);
		}
		return res;
	} catch (err) {
		problems.push(`${label}: fetch failed (${err instanceof Error ? err.message : String(err)})`);
		return null;
	}
}

console.log(`Probing ${base}`);

const homeRes = await check(`${base}/`, 200, '/');
const homeHtml = homeRes ? await homeRes.text() : '';

const notFoundRes = await check(`${base}/nonexistent`, 404, '/nonexistent');
const notFoundHtml = notFoundRes ? await notFoundRes.text() : '';
if (notFoundRes?.status === 404 && !notFoundHtml.includes('href="/"')) {
	problems.push('/nonexistent: missing link back to /');
}

for (const path of [
	'/favicon.ico',
	'/favicon.svg',
	'/apple-touch-icon.png',
	'/og-image.png',
	'/robots.txt',
	'/sitemap.xml',
	'/tokens.css',
	'/styles.css'
]) {
	await check(`${base}${path}`, 200, path);
}

// Check every distinct outbound https:// link on /
const outbound = new Set<string>();
for (const m of homeHtml.matchAll(/href="(https:\/\/[^"]+)"/g)) {
	const href = m[1];
	if (href === `${base}/`) continue;
	outbound.add(href);
}

console.log(`Checking ${outbound.size} outbound links...`);
for (const url of outbound) {
	try {
		const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
		if (res.status < 200 || res.status >= 400) {
			problems.push(`outbound ${url}: answered ${res.status}`);
		}
	} catch (err) {
		problems.push(
			`outbound ${url}: fetch failed (${err instanceof Error ? err.message : String(err)})`
		);
	}
}

for (const p of problems) console.log(`FAIL ${p}`);
console.log(problems.length ? `\n${problems.length} issue(s) found.` : '\nAll live checks passed.');
process.exit(problems.length ? 1 : 0);
