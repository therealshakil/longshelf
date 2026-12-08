/**
 * First-published years for the public library (spec 008 FR-052 to FR-054). Every year names its
 * source; none is guessed. Calibre's own date is the edition's (Gutenberg's release year), so it is
 * never used here.
 *
 *   node scripts/showcase-first-years.ts propose "/path/to/Calibre Showcase"
 *       reads each book without a year in docs/showcase/first-years.json: its own title page or
 *       imprint (Standard Ebooks' colophon, Gutenberg's and DocSouth's front matter), then the
 *       matched Wikipedia introduction. Writes a review list to the research folder.
 *   node scripts/showcase-first-years.ts accept
 *       adds the reviewed list's rows marked ok to docs/showcase/first-years.json.
 *   node scripts/showcase-first-years.ts write "/path/to/Calibre Showcase" [--write]
 *       dry run, then writes the First published column through calibredb. Close Calibre first.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { unzip } from './unzip.ts';

const RESEARCH = join(homedir(), '.local/share/longshelf/showcase-research');
const REVIEW = join(RESEARCH, 'first-years-review.json');
const RECORD = new URL('../../../docs/showcase/first-years.json', import.meta.url);
type Year = { year: number; from: string };
type Proposal = Year & {
	key: string;
	title: string;
	author: string;
	evidence: string;
	ok?: boolean;
};

const readRecord = (): Record<string, Year> => JSON.parse(readFileSync(RECORD, 'utf8'));
const text = (html: string) =>
	html
		.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&#8217;|&rsquo;/g, '’')
		.replace(/&[a-z#0-9]+;/gi, ' ')
		.replace(/\s+/g, ' ');

function libraryBooks(library: string) {
	const db = new DatabaseSync(join(library, 'metadata.db'), { readOnly: true, timeout: 5000 });
	const rows = db
		.prepare(
			`SELECT b.id, b.title, b.path, i.type, i.val,
				(SELECT a.name FROM books_authors_link l JOIN authors a ON a.id = l.author
					WHERE l.book = b.id ORDER BY l.id LIMIT 1) AS author,
				(SELECT d.name FROM data d WHERE d.book = b.id AND d.format = 'EPUB') AS epub
			 FROM books b JOIN identifiers i ON i.book = b.id
			 WHERE i.type IN ('gutenberg', 'standardebooks', 'docsouth')`
		)
		.all() as {
		id: number;
		title: string;
		path: string;
		type: string;
		val: string;
		author: string;
		epub: string | null;
	}[];
	db.close();
	return rows.map((r) => ({
		...r,
		key: `${r.type}:${r.val}`,
		file: r.epub ? join(library, r.path, `${r.epub}.epub`) : null
	}));
}

/** The opening of the book itself: Standard Ebooks' colophon, else the first pages of text. */
function frontMatter(file: string) {
	const zip = unzip(file);
	const names = [...zip.keys()].filter((n) => /\.x?html?$/i.test(n)).sort();
	const colophon = names.find((n) => /colophon/i.test(n));
	if (colophon) return { colophon: text(zip.get(colophon)!().toString('utf8')) };
	let opening = '';
	for (const n of names) {
		opening += text(zip.get(n)!().toString('utf8'));
		if (opening.length > 12000) break;
	}
	const start = opening.search(/\*\*\* ?START OF/i);
	return { opening: (start >= 0 ? opening.slice(start) : opening).slice(0, 8000) };
}

const IMPRINT: [RegExp, string][] = [
	[
		/Original publication:[^.]{0,120}?\b(1[5-9]\d\d)\b/i,
		'Gutenberg’s note of the original publication'
	],
	[
		/Entered,? according to (?:the )?Act of Congress,? in the year (?:of our Lord )?(1[6-9]\d\d)/i,
		'the book’s copyright entry'
	],
	[/Copyright(?:ed)?,? (?:by [^,.]{1,60},? )?(1[6-9]\d\d)/i, 'the book’s copyright line'],
	[/(?:Printed|Published) (?:by|for) [^.]{1,80}?[.,]?\s*(1[6-9]\d\d)\b/i, 'the book’s imprint']
];

function propose(library: string) {
	const known = readRecord();
	const wikipedia: { id: number; url: string; intro: string }[] = existsSync(
		join(RESEARCH, 'wikipedia/details.json')
	)
		? JSON.parse(readFileSync(join(RESEARCH, 'wikipedia/details.json'), 'utf8'))
		: [];
	const intro = new Map(wikipedia.map((w) => [w.id, w]));
	const out: Proposal[] = [];
	let none = 0;
	for (const b of libraryBooks(library)) {
		if (known[b.key]) continue;
		const base = { key: b.key, title: b.title, author: b.author };
		const front = b.file && existsSync(b.file) ? frontMatter(b.file) : {};
		const se = front.colophon?.match(/(?:was|were) (?:first )?published in (1[5-9]\d\d)/i);
		if (se) {
			out.push({
				...base,
				year: Number(se[1]),
				from: 'Standard Ebooks’ colophon',
				evidence: around(front.colophon!, se.index!)
			});
			continue;
		}
		const hit = front.opening
			? IMPRINT.map(([re, from]) => ({ m: front.opening!.match(re), from })).find((h) => h.m)
			: undefined;
		if (hit?.m) {
			out.push({
				...base,
				year: Number(hit.m[1]),
				from: hit.from,
				evidence: around(front.opening!, hit.m.index!)
			});
			continue;
		}
		const w = intro.get(b.id);
		// Published before written: Boris Godunov was written in 1825 and published in 1831.
		const wm =
			w?.intro.match(/\b(?:published|issued) in (1[5-9]\d\d)\b/i) ??
			w?.intro.match(/\bis an? (1[5-9]\d\d)\b|\bwritten in (1[5-9]\d\d)\b/i);
		if (w && wm) {
			const page = decodeURIComponent(w.url.split('/wiki/')[1]).replace(/_/g, ' ');
			out.push({
				...base,
				year: Number(wm[1] ?? wm[2] ?? wm[3]),
				from: `Wikipedia, ${page}`,
				evidence: around(w.intro, wm.index!)
			});
			continue;
		}
		none++;
	}
	writeFileSync(REVIEW, JSON.stringify(out, null, '\t') + '\n');
	const by = (f: string) => out.filter((p) => p.from.startsWith(f)).length;
	console.log(
		`${out.length} years proposed (Standard Ebooks ${by('Standard')}, front matter ${out.length - by('Standard') - by('Wikipedia')}, Wikipedia ${by('Wikipedia')}); ${none} books with nothing found stay blank.`
	);
	console.log(`Review list: ${REVIEW}`);
}

const around = (s: string, at: number) => s.slice(Math.max(0, at - 60), at + 100).trim();

function accept() {
	const review: Proposal[] = JSON.parse(readFileSync(REVIEW, 'utf8'));
	const record = readRecord();
	const ok = review.filter((p) => p.ok);
	for (const p of ok) record[p.key] = { year: p.year, from: p.from };
	const sorted = Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
	writeFileSync(RECORD, JSON.stringify(sorted, null, '\t') + '\n');
	console.log(
		`${ok.length} of ${review.length} proposed years accepted; ${Object.keys(sorted).length} in all.`
	);
}

function write(library: string, apply: boolean) {
	const record = readRecord();
	const db = new DatabaseSync(join(library, 'metadata.db'), { readOnly: true, timeout: 5000 });
	const column = db
		.prepare(`SELECT id FROM custom_columns WHERE label = 'first_published' AND datatype = 'int'`)
		.get() as { id: number } | undefined;
	const current = new Map(
		column
			? (
					db.prepare(`SELECT book, value FROM custom_column_${column.id}`).all() as {
						book: number;
						value: number;
					}[]
				).map((r) => [r.book, Number(r.value)])
			: []
	);
	db.close();
	const changes = libraryBooks(library).flatMap((b) => {
		const next = record[b.key]?.year;
		return next === current.get(b.id) ? [] : [{ ...b, next }];
	});
	if (!column)
		console.log(
			apply ? 'Adding the First published column.' : 'Would add the First published column.'
		);
	for (const c of changes) console.log(`${c.title}: ${c.next ?? '(none)'}`);
	console.log(`${changes.length} books ${apply ? 'updated' : 'would change'}.`);
	if (!apply) return;
	const calibredb = (args: string[]) => {
		const r = spawnSync('calibredb', [...args, '--library-path', library], { encoding: 'utf8' });
		if (r.error || r.status !== 0) {
			console.error(r.error?.message ?? r.stderr.trim());
			console.error(
				'That didn’t go through. If Calibre has this library open, close it and run again.'
			);
			process.exit(1);
		}
	};
	if (!column) calibredb(['add_custom_column', 'first_published', 'First published', 'int']);
	for (const c of changes)
		calibredb(['set_custom', 'first_published', String(c.id), String(c.next ?? '')]);
	console.log('Done. Upload the library to show them.');
}

const [mode, library, flag] = process.argv.slice(2);
if (mode === 'propose' && library) propose(library);
else if (mode === 'accept') accept();
else if (mode === 'write' && library) write(library, flag === '--write');
else {
	console.error('Use propose <library>, accept, or write <library> [--write].');
	process.exit(1);
}
