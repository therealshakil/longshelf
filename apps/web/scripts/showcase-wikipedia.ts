/**
 * Descriptions and covers for the public library's Gutenberg and DocSouth books, from English
 * Wikipedia (CC BY-SA 4.0, credited) and Wikimedia Commons (free licences only). Writes go
 * through `calibredb` only (Longshelf principle 2). Close Calibre before `apply --write`.
 *
 *   node scripts/showcase-wikipedia.ts match            find each book's article, checked on Wikidata
 *   node scripts/showcase-wikipedia.ts details          fetch the introductions and lead images
 *   node scripts/showcase-wikipedia.ts apply            dry run: writes preview.txt, changes nothing
 *   node scripts/showcase-wikipedia.ts apply --write    writes them into Calibre
 *
 * A match counts only when the article's Wikidata item names the book's own author (P50).
 * A description is written only to a book with none; a cover replaces only a generated one.
 * Each step saves after every book and picks up where it stopped. Working files live in
 * ~/.local/share/longshelf/showcase-research/wikipedia/. Then upload the library.
 * Owner decisions (2026-12-06): any reusable licence with credit; the rules below came from
 * the review of all 84 matches that day.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const LIB = process.env.LONGSHELF_SHOWCASE_LIBRARY ?? join(homedir(), 'Calibre Showcase');
const DIR = join(homedir(), '.local/share/longshelf/showcase-research/wikipedia');
mkdirSync(join(DIR, 'img'), { recursive: true });
const UA = { 'user-agent': 'Longshelf/showcase (+https://github.com/therealshakil/longshelf)' };
const CREDIT = 'Adapted from <a href=';

// Left blank: the article describes another work (the poem, not the 1926 collection; Clotel 1853,
// not Clotelle 1864), or its text has errors (The Black Tulip, and ids 159 and 401).
const BLANK = new Set([28, 100, 119, 159, 401]);
// Lead images that aren't of the book: a painting, portraits, a modern photo, a street scene, a stage
// watercolour, a PDF.
const NOT_THE_BOOK = new Set([
	'SchlafzimmerBartholomaeusnacht.jpg',
	'Marie_Antoinette_Adult9.jpg',
	'Chateau_de_Montsoreau_Museum_of_contemporary_art_Loire_Valley_France.jpg',
	'Naples_-_Calash.jpg',
	'Houghton_MS_Thr_709_-_Courbold,_Corsican_Brothers_-_crop.jpg',
	'Frederick_Douglass_as_a_younger_man.jpg',
	'Josiah_Henson.jpg',
	'Quincas_Borba.pdf',
	'Myladys_son_1925_David_Ljungdahl_021.jpg' // a scene, no title on it (2026-12-07)
]);
const SKIP_COVER = new Set([119]); // a different edition of a different text
// Gutenberg's and the fill's generated covers; anything else is a real scan and stays.
const GENERATED = new Set(['1466x2200', '1375x2200', 'none']);
const MAX = 750; // characters of description
// Sentences dropped wherever they appear: modern reprints and editions, and a quoted slur.
const DROP =
	/Kessinger|Random House|Project Gutenberg|new edition appeared|new translation|nigger/i;

type Book = {
	id: number;
	title: string;
	author: string;
	path: string;
	has_cover: number;
	lang: string | null;
};
type Match = {
	id: number;
	short: string;
	article?: string;
	qid?: string;
	why?: string;
	langRoute?: number | boolean; // language routes tried; true = route 1 (older runs)
};
type Detail = {
	id: number;
	title: string;
	url: string;
	intro: string;
	image?: { name: string; file: string; licence: string; nonFree: boolean; mime: string };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const load = <T>(f: string, empty: T): T =>
	existsSync(join(DIR, f)) ? JSON.parse(readFileSync(join(DIR, f), 'utf8')) : empty;
const save = (f: string, v: unknown) => writeFileSync(join(DIR, f), JSON.stringify(v, null, '\t'));

// Waits out network drops and rate limits, however long they take.
async function getJson(url: string) {
	for (let a = 0; ; a++) {
		try {
			const t = await (await fetch(url, { headers: UA })).text();
			if (t.startsWith('{')) return JSON.parse(t);
		} catch {
			/* network drop */
		}
		console.log(`  waiting for the network (try ${a + 1}), will carry on by itself`);
		await sleep(Math.min(60000, 15000 * (a + 1)));
	}
}

const norm = (s = '') =>
	s
		.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9 ]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
const shortTitle = (t: string) => t.split(/[:;.,—]| being | or, | or /i)[0].trim();
const surnames = (author: string) =>
	author
		.split('&')
		.map((a) => norm(a.split(',')[0]))
		.filter(Boolean);

function books(): Book[] {
	const d = new DatabaseSync(join(LIB, 'metadata.db'), { readOnly: true, timeout: 5000 });
	return d
		.prepare(
			`SELECT b.id, b.title, b.author_sort AS author, b.path, b.has_cover,
			  (SELECT l.lang_code FROM books_languages_link k JOIN languages l ON l.id = k.lang_code
			   WHERE k.book = b.id LIMIT 1) AS lang
			 FROM books b
			 WHERE NOT EXISTS (SELECT 1 FROM identifiers i WHERE i.book = b.id AND i.type = 'standardebooks')
			 ORDER BY b.id`
		)
		.all() as Book[];
}

// ---- match ----

type Entity = {
	id?: string;
	claims?: Record<string, { mainsnak?: { datavalue?: { value?: { id?: string } } } }[]>;
	sitelinks?: { enwiki?: { title: string } };
	labels?: { en?: { value: string } };
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loosely typed API answers
type Api = any;
const entityCache = new Map<string, Entity>();
async function entities(ids: string[]) {
	const need = ids.filter((id) => !entityCache.has(id));
	for (let i = 0; i < need.length; i += 50) {
		const j = await getJson(
			'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks|labels&languages=en&sitefilter=enwiki&ids=' +
				need.slice(i, i + 50).join('|')
		);
		for (const [id, e] of Object.entries(j.entities ?? {})) entityCache.set(id, e);
		await sleep(1000);
	}
	return ids.map((id) => entityCache.get(id)).filter(Boolean);
}
const claimIds = (e: Entity, p: string): string[] =>
	(e.claims?.[p] ?? []).map((c) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);

// Only works carry an author (P50), so the book's author there is the test.
async function byAuthor(e: Entity, book: Book) {
	if (claimIds(e, 'P31').includes('Q5')) return false;
	const ids = claimIds(e, 'P50');
	if (!ids.length) return false;
	const names = (await entities(ids)).map((a) => norm(a.labels?.en?.value));
	return surnames(book.author).some((s) =>
		names.some((n) => n.split(' ').includes(s) || n.includes(s))
	);
}

// Wikidata language codes for the library's non-English books (Calibre stores ISO 639-2).
const LANG: Record<string, string> = {
	fra: 'fr',
	fin: 'fi',
	ita: 'it',
	por: 'pt',
	rus: 'ru',
	spa: 'es',
	epo: 'eo',
	deu: 'de'
};

// 3. A translated edition: search Wikidata in the book's own language, follow an edition to the
// work it translates (P629), and take that work's English article. Nothing is translated.
async function byLanguage(b: Book, short: string) {
	const wl = LANG[b.lang ?? ''];
	if (!wl) return null;
	const w = await getJson(
		`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=${wl}&uselang=${wl}&type=item&limit=7&search=` +
			encodeURIComponent(short)
	);
	await sleep(1000);
	for (const e of await entities((w.search ?? []).map((r: Api) => r.id))) {
		for (const x of [e, ...(await entities(claimIds(e, 'P629')))]) {
			const link = x.sitelinks?.enwiki?.title;
			if (link && (await byAuthor(x, b))) return { article: link, qid: x.id };
		}
	}
	// 4. The language's own Wikipedia: an article whose title starts like the book's, then its
	// link to English through Wikidata. Most Finnish and Italian titles aren't Wikidata labels.
	const s = await getJson(
		`https://${wl}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=` +
			encodeURIComponent(`${short} ${b.author.split(',')[0].split('&')[0].trim()}`)
	);
	await sleep(1000);
	const want = norm(short)
		.replace(/ (i|ii|iii|iv|v|vi)$/, '')
		.split(' ')
		.slice(0, 3)
		.join(' ');
	for (const r of s.query?.search ?? []) {
		if (!sameTitle(want, norm(r.title.replace(/\s*\(.*\)$/, '')))) continue;
		const p = await getJson(
			`https://${wl}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=` +
				encodeURIComponent(r.title)
		);
		await sleep(1000);
		const qid = (Object.values(p.query.pages)[0] as Api)?.pageprops?.wikibase_item;
		const [e] = qid ? await entities([qid]) : [];
		if (!e) continue;
		for (const x of [e, ...(await entities(claimIds(e, 'P629')))]) {
			const link = x.sitelinks?.enwiki?.title;
			if (link && (await byAuthor(x, b))) return { article: link, qid: x.id };
		}
	}
	return null;
}
const LANG_ROUTES = 3;

// Spelling variants pass (Esau e Jacob / Esaú e Jacó, Venti anni / Vent'anni); a different
// distinctive word fails (capitaine Paul / capitaine Pamphile). Words of four letters or more
// must all match on their first four; two thirds of all the words must match.
function sameTitle(want: string, title: string) {
	const a = want.split(' ').filter(Boolean);
	const b = title.split(' ').filter(Boolean);
	if (!a.length) return false;
	const hit = (w: string) =>
		b.some((t) => t === w || (w.length >= 4 && t.slice(0, 4) === w.slice(0, 4)));
	return (
		a.filter((w) => w.length >= 4).every(hit) &&
		a.filter(hit).length >= Math.ceil((a.length * 2) / 3)
	);
}
const routesTried = (m: Match) => (m.langRoute === true ? 1 : Number(m.langRoute ?? 0));

async function match() {
	const done: Match[] = load('matches.json', []);
	for (const b of books()) {
		const old = done.find((m) => m.id === b.id);
		if (old) {
			// Earlier runs had no language route: try it once on unmatched translations.
			if (old.article || routesTried(old) >= LANG_ROUTES || !LANG[b.lang ?? '']) continue;
			const r = await byLanguage(b, old.short);
			old.langRoute = LANG_ROUTES;
			if (r) Object.assign(old, r);
			save('matches.json', done);
			console.log(
				`${r ? 'matched' : 'none   '} ${b.id} | ${old.short}${r ? ' → ' + r.article : ''}`
			);
			continue;
		}
		const short = shortTitle(b.title);
		const m: Match = { id: b.id, short };
		// 1. Wikipedia search by short title and surname; the article title must start like the book's.
		const s = await getJson(
			'https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=' +
				encodeURIComponent(`"${short}" ${b.author.split(',')[0].split('&')[0].trim()}`)
		);
		await sleep(1000);
		const want = norm(short.replace(/\(.*?\)/g, ''))
			.replace(/^(the|a|an|le|la|les) /, '')
			.split(' ')
			.slice(0, 4)
			.join(' ');
		const hit = (s.query?.search ?? []).find((r: Api) => {
			const t = norm(r.title.replace(/\s*\(.*\)$/, '')).replace(/^(the|a|an|le|la|les) /, '');
			return want && t.length > 3 && (t === want || t.startsWith(want) || want.startsWith(t));
		});
		if (hit) {
			const p = await getJson(
				'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=' +
					encodeURIComponent(hit.title)
			);
			await sleep(1000);
			const qid = (Object.values(p.query.pages)[0] as Api)?.pageprops?.wikibase_item;
			const [e] = qid ? await entities([qid]) : [];
			if (e && (await byAuthor(e, b))) Object.assign(m, { article: hit.title, qid });
			else m.why = `rejected ${hit.title}`;
		}
		// 2. Otherwise Wikidata by title: the first written work by this author with an English article.
		if (!m.article) {
			const w = await getJson(
				'https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&type=item&limit=7&search=' +
					encodeURIComponent(short)
			);
			await sleep(1000);
			for (const e of await entities((w.search ?? []).map((r: Api) => r.id))) {
				const link = e.sitelinks?.enwiki?.title;
				if (link && (await byAuthor(e, b))) {
					Object.assign(m, { article: link, qid: e.id });
					break;
				}
			}
		}
		if (!m.article && LANG[b.lang ?? '']) {
			const r = await byLanguage(b, short);
			m.langRoute = LANG_ROUTES;
			if (r) Object.assign(m, r);
		}
		done.push(m);
		save('matches.json', done);
		console.log(
			`${m.article ? 'matched' : 'none   '} ${b.id} | ${short}${m.article ? ' → ' + m.article : ''}`
		);
	}
	console.log(
		`\n${done.filter((m) => m.article).length} of ${done.length} books have a checked article.`
	);
}

// ---- details ----

const strip = (s = '') => s.replace(/<[^>]+>/g, '').trim();
const mime = (f: string) =>
	execFileSync('file', ['-b', '--mime-type', f], { encoding: 'utf8' }).trim();

async function download(url: string, file: string) {
	for (let a = 0; a < 20; a++) {
		await sleep(3000 * Math.min(a + 1, 10));
		try {
			writeFileSync(file, Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer()));
			const m = mime(file);
			if (m.startsWith('image/')) return m;
			console.log(`  came back as ${m}, trying again`);
		} catch {
			console.log('  download dropped, trying again');
		}
	}
	return 'failed';
}

async function details() {
	const matches: Match[] = load('matches.json', []);
	const done: Detail[] = load('details.json', []);
	const seen = new Set(done.map((d) => d.id));
	const fetched = new Map<string, string>(); // Commons file → local file, for volumes sharing one
	for (const d of done) if (d.image) fetched.set(d.image.name, d.image.file);
	for (const m of matches) {
		if (!m.article || seen.has(m.id)) continue;
		const p = await getJson(
			'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=extracts|pageimages|info&exintro=1&explaintext=1&piprop=name&inprop=url&titles=' +
				encodeURIComponent(m.article)
		);
		const page: Api = Object.values(p.query.pages)[0];
		const rec: Detail = {
			id: m.id,
			title: m.short,
			url: page.fullurl,
			intro: (page.extract ?? '').trim()
		};
		const name: string | undefined = page.pageimage;
		if (name && /\.(jpe?g|png)$/i.test(name)) {
			await sleep(1500);
			const ii = await getJson(
				'https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&titles=' +
					encodeURIComponent('File:' + name)
			);
			const info = (Object.values(ii.query.pages)[0] as Api).imageinfo?.[0];
			if (info) {
				const meta = info.extmetadata ?? {};
				const licence = strip(meta.LicenseShortName?.value);
				const nonFree = meta.NonFree?.value === 'true' || /fair use|non-free/i.test(licence);
				let file = fetched.get(name);
				let type = file && existsSync(file) ? mime(file) : '';
				if (!nonFree && !type.startsWith('image/')) {
					file = join(DIR, 'img', `${m.id}${name.slice(name.lastIndexOf('.')).toLowerCase()}`);
					type = await download(info.url, file);
					fetched.set(name, file);
				}
				if (file) rec.image = { name, file, licence, nonFree, mime: type };
			}
		}
		done.push(rec);
		save('details.json', done);
		console.log(
			`${m.id} | ${page.title} | ${rec.intro.length} chars | ${rec.image ? rec.image.licence || 'no licence' : 'no image'}`
		);
		await sleep(1500);
	}
	console.log(
		`\n${done.length} articles; ${done.filter((d) => d.image && !d.image.nonFree).length} with a free lead image.`
	);
}

// ---- apply ----

const SENTENCE = /(?<!\b[A-Z]\.)(?<=[.!?]["”’)]?)\s+(?=["“(]?[A-Z])/;
function trim(text: string) {
	const paras = text
		.replace(/The Viscount of Bragelonne\/Between Two Kings or /, '')
		.replace(/\s*\([^()]*(?:[Ѐ-ӿ]|\[|romanized)[^()]*\)/g, '') // native script, pronunciation
		.replace(/ and released in electronic form by Project Gutenberg in \d+/, '')
		.replace(/\bThey authors\b/, 'The authors') // Wikipedia's typo, The Man Farthest Down
		.replace(/ ,/g, ',')
		.replace(/  +/g, ' ')
		.split(/\n+/)
		.map((p) => p.trim())
		.filter((p) => p && !p.endsWith(':')) // a lead-in to a block quote
		.map((p) =>
			p
				.split(SENTENCE)
				.filter((s) => !DROP.test(s))
				.join(' ')
		)
		.filter(Boolean);
	const out: string[] = [];
	let len = 0;
	for (const p of paras.slice(0, 2)) {
		if (len + p.length <= MAX) {
			out.push(p);
			len += p.length;
			continue;
		}
		if (!out.length) {
			// the first paragraph alone is too long: whole sentences up to the limit, at least one
			const kept: string[] = [];
			for (const s of p.split(SENTENCE)) {
				if (kept.length && kept.join(' ').length + s.length + 1 > MAX) break;
				kept.push(s);
			}
			out.push(kept.join(' '));
		}
		break;
	}
	return out;
}

const esc = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function apply(write: boolean) {
	const db = new DatabaseSync(join(LIB, 'metadata.db'), { readOnly: true, timeout: 5000 });
	const comment = (id: number) =>
		(db.prepare('SELECT text FROM comments WHERE book = ?').get(id) as { text: string } | undefined)
			?.text ?? '';
	const byId = new Map(books().map((b) => [b.id, b]));
	// Calibre scales every cover to fit 1466x2200, so a written cover looks generated by size alone.
	const coversDone = new Set(load<number[]>('covers-written.json', []));
	let pv = '';
	let n = 0;
	for (const d of load<Detail[]>('details.json', [])) {
		const b = byId.get(d.id);
		if (!b) continue;
		const has = comment(d.id);
		const useDesc = !BLANK.has(d.id) && !!d.intro && !has;
		const coverFile = join(LIB, b.path, 'cover.jpg');
		const dims =
			b.has_cover && existsSync(coverFile)
				? execFileSync('identify', ['-format', '%wx%h', coverFile + '[0]'], {
						encoding: 'utf8'
					}).trim()
				: 'none';
		const img = d.image;
		const useCover =
			!!img &&
			!img.nonFree &&
			img.mime.startsWith('image/') &&
			!NOT_THE_BOOK.has(img.name) &&
			!SKIP_COVER.has(d.id) &&
			!coversDone.has(d.id) &&
			GENERATED.has(dims);
		if (!useDesc && !useCover) continue;
		const paras = useDesc ? trim(d.intro) : [];
		const note = `${useDesc ? 'description' : has.includes(CREDIT) ? '(description already in)' : ''}${useCover ? ' + cover' : ''}`;
		pv += `## ${d.id} ${b.title.slice(0, 60)} | ${note}${useCover ? ` | ${img!.name} (${img!.licence})` : ''}\n${paras.join('\n')}\n\n`;
		n++;
		if (!write) continue;
		const args = ['set_metadata', '--library-path', LIB, String(d.id)];
		if (useDesc) {
			const html = paras.map((p) => `<p>${esc(p)}</p>`);
			html.push(`<p>${CREDIT}"${esc(d.url)}">Wikipedia</a>, CC BY-SA 4.0.</p>`);
			args.push('--field', `comments:${html.join('\n')}`);
		}
		if (useCover) args.push('--field', `cover:${img!.file}`);
		const r = spawnSync('calibredb', args, { encoding: 'utf8' });
		if (r.status !== 0) {
			console.error(r.stderr.trim());
			console.error(
				'That didn’t go through. If Calibre has this library open, close it and run again.'
			);
			process.exit(1);
		}
		if (useCover) {
			coversDone.add(d.id);
			save('covers-written.json', [...coversDone]);
		}
		console.log(`ok ${d.id} | ${b.title.slice(0, 60)} | ${note}`);
	}
	writeFileSync(join(DIR, 'preview.txt'), pv);
	console.log(`\n${n} books ${write ? 'written' : 'to write; see ' + join(DIR, 'preview.txt')}.`);
}

const [step, flag] = process.argv.slice(2);
if (step === 'match') await match();
else if (step === 'details') await details();
else if (step === 'apply') apply(flag === '--write');
else console.error('Give a step: match, details or apply [--write].');
