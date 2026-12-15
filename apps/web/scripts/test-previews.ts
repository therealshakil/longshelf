/**
 * Will a shared link show its preview? (spec 016 SC-005, T026)
 *   pnpm --filter web test:previews https://diaspora.example
 *   pnpm --filter web test:previews https://diaspora.example --only /library/authors/mary-prince
 * Asks for every page in the sitemap as WhatsApp does, and checks it against Meta's published rules
 * (developers.facebook.com/documentation/business-messaging/whatsapp/link-previews): the head within
 * the first 300 KB; title, summary and address in the head and not empty; an absolute image under
 * 600 KB, at least 300 px wide and at most 4:1. Each tag must open with its name, as some preview
 * readers expect. WhatsApp itself has no test tool, so one look in the app stays the final check.
 * One request per page and per image, a few at a time. On demand, never part of build or deploy.
 */
import { parseArgs } from 'node:util';

const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: { only: { type: 'string', multiple: true } }
});
const base = (positionals[0] ?? '').replace(/\/+$/, '');
if (!base) {
	console.error('Usage: pnpm --filter web test:previews <https://a-public-library> [--only /path]');
	process.exit(2);
}
const AT_ONCE = 6;
const HEADERS = { 'user-agent': 'WhatsApp/2.2236.3 N', 'accept-language': 'en' };
const HEAD_LIMIT = 300 * 1024;
const IMAGE_LIMIT = 600 * 1024;

/** Tries again when the connection drops. Any answer, good or bad, is kept. */
async function reach(url: string): Promise<Response> {
	for (let left = 3; ; left--) {
		try {
			return await fetch(url, { headers: HEADERS });
		} catch (err) {
			if (!left) throw err;
			await new Promise((r) => setTimeout(r, 2000));
		}
	}
}

async function each<T, R>(list: T[], fn: (x: T) => Promise<R>): Promise<R[]> {
	const out: R[] = [];
	for (let i = 0; i < list.length; i += AT_ONCE)
		out.push(...(await Promise.all(list.slice(i, i + AT_ONCE).map(fn))));
	return out;
}

const unescape = (s: string) =>
	s
		.replace(/&#39;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');

/** Width and height from a PNG, JPEG, GIF or WebP header; null when it isn't one of those. */
function size(b: Uint8Array): { w: number; h: number } | null {
	const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
	if (b[0] === 0x89 && b[1] === 0x50) return { w: v.getUint32(16), h: v.getUint32(20) };
	if (b[0] === 0x47 && b[1] === 0x49) return { w: v.getUint16(6, true), h: v.getUint16(8, true) };
	if (b[0] === 0x52 && b[8] === 0x57) {
		const kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
		if (kind === 'VP8 ')
			return { w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff };
		if (kind === 'VP8L') {
			const n = v.getUint32(21, true);
			return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 };
		}
		if (kind === 'VP8X')
			return {
				w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)),
				h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16))
			};
		return null;
	}
	if (b[0] === 0xff && b[1] === 0xd8) {
		for (let i = 2; i + 9 < b.length;) {
			if (b[i] !== 0xff) return null;
			const m = b[i + 1];
			if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
				return { w: v.getUint16(i + 7), h: v.getUint16(i + 5) };
			i += 2 + v.getUint16(i + 2);
		}
	}
	return null;
}

const sitemap = await (await reach(`${base}/sitemap.xml`)).text();
const paths = flags.only?.length
	? flags.only
	: [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => unescape(m[1]).slice(base.length));
console.log(`${base}: ${paths.length} pages, asked for as WhatsApp`);

const problems: string[] = [];
let withImage = 0;
const images = new Map<string, string[]>();

await each(paths, async (path) => {
	const res = await reach(base + path);
	const bytes = new Uint8Array(await res.arrayBuffer());
	const html = new TextDecoder().decode(bytes);
	const say = (s: string) => problems.push(`${path}: ${s}`);
	if (res.status !== 200) return say(`answered ${res.status}`);
	const end = html.indexOf('</head>');
	if (end < 0) return say('no </head>');
	if (new TextEncoder().encode(html.slice(0, end)).length > HEAD_LIMIT)
		say('head ends past the first 300 KB');
	const head = html.slice(0, end);
	if (/<(meta|link) data-page/.test(head)) say('a tag opens with data-page, not its name');
	const og = new Map<string, string>();
	for (const m of head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g))
		og.set(m[1], unescape(m[2]).trim());
	for (const k of ['og:title', 'og:description', 'og:url'])
		if (!og.get(k)) say(`${k} missing or empty`);
	if (og.get('og:url') && og.get('og:url') !== base + path) say(`og:url is ${og.get('og:url')}`);
	const img = og.get('og:image');
	if (!img) return;
	withImage++;
	if (!/^https?:\/\//.test(img)) return say(`og:image isn't absolute: ${img}`);
	images.set(img, [...(images.get(img) ?? []), path]);
});

await each([...images], async ([url, usedBy]) => {
	const res = await reach(url);
	const b = new Uint8Array(await res.arrayBuffer());
	const say = (s: string) => problems.push(`${usedBy[0]}: image ${s}`);
	if (res.status !== 200) return say(`answered ${res.status}`);
	if (!res.headers.get('content-type')?.startsWith('image/'))
		say(`served as ${res.headers.get('content-type')}`);
	if (b.length >= IMAGE_LIMIT) say(`is ${Math.round(b.length / 1024)} KB, over 600 KB`);
	const d = size(b);
	if (!d) return say('size unreadable (not PNG, JPEG, GIF or WebP)');
	if (d.w < 300) say(`is ${d.w} px wide, under 300`);
	if (d.w / d.h > 4) say(`is ${d.w}×${d.h}, wider than 4:1`);
});

console.log(`${withImage} of ${paths.length} pages name an image; ${images.size} images checked`);
for (const p of problems) console.log(`FAIL ${p}`);
console.log(problems.length ? `\n${problems.length} to look at.` : '\nAll pages meet the rules.');
process.exit(problems.length ? 1 : 0);
