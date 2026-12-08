/**
 * In its time for the public library (spec 008 amendment 5): the owner's approved passages, from
 * the review page's files to Calibre's Voices column. Nothing here writes a word of the passages:
 * they are copied from public-domain sources, and the only mends are the ones the record lists.
 *
 *   node scripts/showcase-voices.ts build "/path/to/Calibre Showcase"   review files → docs/showcase/voices.json
 *   node scripts/showcase-voices.ts check                               every sentence is in its source (SC-015)
 *   node scripts/showcase-voices.ts write "/path/to/Calibre Showcase"   dry run: lists changes
 *   node scripts/showcase-voices.ts write "/path/to/Calibre Showcase" --write
 *
 * The review files live in ~/.local/share/longshelf/showcase-research/voices/, one pair per round
 * (candidates.json and choices.json, then candidates-round2.json and choices-round2.json), with the
 * source texts in text/ and sources/flat/. Close Calibre before writing, then upload the library.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { VoicesSchema, type Voice } from '@longshelf/shared/library';
import { sourceInfo } from '@longshelf/shared/library';

const RESEARCH = join(homedir(), '.local/share/longshelf/showcase-research/voices');
const RECORD = new URL('../../../docs/showcase/voices.json', import.meta.url);

interface Candidate {
	id: number;
	title: string;
	passages: {
		kind: 'author' | 'period';
		who: string;
		year: number;
		source: string;
		url?: string;
		unit: 'sentence' | 'paragraph';
		units: string[];
		suggested: number[];
		fixes: string[];
		note?: string | null;
		/** Round two on: the voice kind, set when the passage was chosen (plan A5-2). */
		vkind?: Voice['kind'];
		/** Round two on: the source text, relative to the research folder. */
		file?: string;
	}[];
}
type Choices = Record<string, { decision?: string; picks?: Record<string, number[]> }>;
type Record_ = Record<string, { title: string; voices: Voice[] }>;

/** A period source's kind, set by hand and checked by the content reviewer (plan A5-2, T072). */
const PERIOD_KIND: Record<
	string,
	{ kind: Voice['kind']; work: string; text: string; year?: number; note?: string }
> = {
	'The Negro in Literature and Art in the United States (revised edition)': {
		kind: 'history',
		work: 'The Negro in Literature and Art in the United States',
		text: 'brawley-lit.txt',
		// The quoted chapters are the 1918 edition's (preface signed 1917); the 1921 revision added
		// ch. XIII only (content reviewer, 2026-12-08). We quote the 1921 text, and say so.
		year: 1918,
		note: 'Quoted from the revised edition of 1921'
	},
	'Women of Achievement': {
		kind: 'essay',
		work: 'Women of Achievement',
		text: 'brawley-women.txt'
	},
	// Biographical sketches, not a literary history (content reviewer, 2026-12-08).
	'The Black Man: His Antecedents, His Genius, and His Achievements': {
		kind: 'essay',
		work: 'The Black Man: His Antecedents, His Genius, and His Achievements',
		text: 'brown-blackman.txt'
	}
};

/** The research build's mends (build.py FIXES), applied to a source before it's searched. */
const MENDS: [RegExp, string][] = [
	[/\bmu latto\b/g, 'mulatto'],
	[/\bcon clusion\b/g, 'conclusion'],
	[/\b([a-z]{2,})- ([a-z]{2,})\b/g, '$1$2'],
	[/" Unfettered "/g, '"Unfettered"'],
	[/\s+([,;:.!?])(?=\s|$)/g, '$1']
];
/** Round two's mends (build_round2.py FIXES), for the scanned and Gutenberg texts it quotes. */
const MENDS_2: [RegExp, string][] = [
	[/^\[\d+\]\s*/gm, ''],
	[/‘lution/g, 'lution'],
	[/'The former/g, 'The former'],
	[/\bPhlUis\b/g, 'Phillis'],
	[/''/g, '"'],
	[/\bcon tain\b/g, 'contain'],
	[/\bfuolsl\*/g, 'fools!'],
	[/\btrie\b/g, 'the'],
	[/\brg11\b/g, '1911']
];
const DROPCAP = 'a drop capital set in capitals';
/** A drop capital printed in capitals reads as sentence case: "THE General" → "The General". */
function dropcap(line: string) {
	const words = line.split(' ');
	let n = 0;
	while (n < Math.min(3, words.length - 1) && /^[A-Z]{2,}$/.test(words[n])) n++;
	if (!n || (/^[A-Z]+$/.test(words[n]) && words[n] !== 'I')) return line;
	const fixed = [
		words[0][0] + words[0].slice(1).toLowerCase(),
		...words.slice(1, n).map((w) => w.toLowerCase())
	];
	return [...fixed, ...words.slice(n)].join(' ');
}
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
const mend = (s: string, round2 = false) =>
	MENDS.reduce(
		(t, [re, to]) => t.replace(re, to),
		flat(
			(round2 ? MENDS_2.reduce((t, [re, to]) => t.replace(re, to), s) : s)
				.split('\n')
				.map(dropcap)
				.join('\n')
		)
	);

/** Each round's candidates with the owner's choices. */
const ROUNDS = [
	['candidates.json', 'choices.json'],
	['candidates-round2.json', 'choices-round2.json']
] as const;
const rounds = () =>
	ROUNDS.map(([c, ch]) => ({
		candidates: JSON.parse(readFileSync(join(RESEARCH, c), 'utf8')) as Candidate[],
		choices: JSON.parse(readFileSync(join(RESEARCH, ch), 'utf8')) as Choices
	}));
/** The author's own words come first in a year, before a sponsor's or a critic's (FR-046). */
const order = (v: Voice) => (v.kind === 'preface' ? 0 : 1);

/** Picked units in order: runs of neighbours joined, gaps marked with " … " (FR-048). */
export function joinPicks(units: string[], picks: number[], unit: 'sentence' | 'paragraph') {
	const sorted = [...new Set(picks)].sort((a, b) => a - b);
	if (unit === 'paragraph') return sorted.map((i) => units[i]);
	const runs: string[][] = [];
	sorted.forEach((i, n) => {
		if (n && i === sorted[n - 1] + 1) runs.at(-1)!.push(units[i]);
		else runs.push([units[i]]);
	});
	return [runs.map((r) => r.join(' ')).join(' … ')];
}

function sourceKeys(library: string) {
	const db = new DatabaseSync(join(library, 'metadata.db'), { readOnly: true, timeout: 5000 });
	const rows = db
		.prepare(
			`SELECT book, type, val FROM identifiers WHERE type IN ('gutenberg', 'standardebooks', 'docsouth')`
		)
		.all() as { book: number; type: string; val: string }[];
	db.close();
	return new Map(rows.map((r) => [r.book, { kind: r.type, id: r.val }]));
}

function build(library: string) {
	const keys = sourceKeys(library);
	const record: Record_ = {};
	for (const { candidates, choices } of rounds())
		for (const b of candidates) {
			const choice = choices[String(b.id)];
			if (choice?.decision !== 'use') continue;
			const source = keys.get(b.id);
			const info = source && sourceInfo(source as never);
			if (!source || !info) throw new Error(`${b.title} has no public source identifier.`);
			const voices = b.passages.flatMap((p, pi): Voice[] => {
				const picks = choice.picks?.[String(pi)] ?? p.suggested;
				if (!picks.length) return [];
				const period = p.kind === 'period' && !p.vkind ? PERIOD_KIND[p.source] : undefined;
				if (p.kind === 'period' && !period && !p.vkind)
					throw new Error(`No kind set for ${p.source}.`);
				// A passage that opens on its source's first paragraph loses the drop capital's capitals
				const text = joinPicks(p.units, picks, p.unit);
				const opened = picks.includes(0) ? dropcap(text[0]) : text[0];
				const fixes = [...p.fixes];
				if (opened !== text[0] && !fixes.includes(DROPCAP)) fixes.push(DROPCAP);
				text[0] = opened;
				return [
					{
						kind: p.vkind ?? period?.kind ?? 'preface',
						who: p.who,
						year: period?.year ?? p.year,
						work: period?.work ?? (p.vkind ? p.source : b.title),
						url: period ? p.url! : (p.url ?? info.url),
						...((p.note ?? period?.note) ? { note: (p.note ?? period?.note)! } : {}),
						text,
						...(fixes.length ? { fixes: fixes.sort() } : {})
					}
				];
			});
			if (!voices.length) continue;
			const key = `${source.kind}:${source.id}`;
			const all = [...(record[key]?.voices ?? []), ...voices];
			all.sort((a, b) => a.year - b.year || order(a) - order(b));
			record[key] = { title: b.title, voices: VoicesSchema.parse(all) };
		}
	const sorted = Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
	writeFileSync(RECORD, JSON.stringify(sorted, null, '\t') + '\n');
	console.log(`${Object.keys(sorted).length} books written to docs/showcase/voices.json.`);
}

const readRecord = (): Record_ => JSON.parse(readFileSync(RECORD, 'utf8'));

/** SC-015: every sentence, after its listed mends, is found in the text it was copied from. */
function check(library?: string) {
	const record = readRecord();
	const byKey = library
		? new Map([...sourceKeys(library)].map(([book, s]) => [`${s.kind}:${s.id}`, book]))
		: null;
	const candidates = rounds().flatMap((r) => r.candidates);
	const byTitle = new Map(candidates.map((c) => [c.title, c.id]));
	// Round two names its source file on each passage
	const files = new Map(
		candidates.flatMap((c) =>
			c.passages.filter((p) => p.file).map((p) => [`${c.title}|${p.who}|${p.year}`, p.file!])
		)
	);
	let problems = 0;
	let sentences = 0;
	for (const [key, { title, voices }] of Object.entries(record)) {
		const book = byKey?.get(key) ?? byTitle.get(title);
		for (const v of voices) {
			const period = Object.values(PERIOD_KIND).find(
				(p) => p.work === v.work && v.kind !== 'preface'
			);
			const listed = files.get(`${title}|${v.who}|${v.year}`);
			const file = listed ?? join('text', period ? period.text : `book-${book}.txt`);
			const source = mend(readFileSync(join(RESEARCH, file), 'utf8'), !!listed);
			for (const part of v.text.flatMap((p) => p.split(' … '))) {
				sentences++;
				if (!source.includes(flat(part))) {
					problems++;
					console.log(`Not found in ${file} (${title}, ${v.who}): “${part.slice(0, 80)}…”`);
				}
			}
		}
	}
	console.log(`${sentences - problems} of ${sentences} passage parts found in their sources.`);
	if (problems) process.exit(1);
}

function write(library: string, apply: boolean) {
	const record = readRecord();
	const keys = sourceKeys(library);
	const db = new DatabaseSync(join(library, 'metadata.db'), { readOnly: true, timeout: 5000 });
	const column = db
		.prepare(`SELECT id FROM custom_columns WHERE label = 'voices' AND datatype = 'comments'`)
		.get() as { id: number } | undefined;
	const current = new Map(
		column
			? (
					db.prepare(`SELECT book, value FROM custom_column_${column.id}`).all() as {
						book: number;
						value: string;
					}[]
				).map((r) => [r.book, r.value])
			: []
	);
	const titles = new Map(
		(db.prepare('SELECT id, title FROM books').all() as { id: number; title: string }[]).map(
			(r) => [r.id, r.title]
		)
	);
	db.close();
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
	const changes = [...keys].flatMap(([book, s]) => {
		const voices = record[`${s.kind}:${s.id}`]?.voices;
		const next = voices ? JSON.stringify(voices) : '';
		return next === (current.get(book) ?? '') ? [] : [{ book, next }];
	});
	if (!column) console.log(apply ? 'Adding the Voices column.' : 'Would add the Voices column.');
	for (const c of changes)
		console.log(
			`${titles.get(c.book)}: ${c.next ? (JSON.parse(c.next).length === 1 ? 'one passage' : `${JSON.parse(c.next).length} passages`) : '(none)'}`
		);
	console.log(`${changes.length} books ${apply ? 'updated' : 'would change'}.`);
	if (!apply) return;
	if (!column) calibredb(['add_custom_column', 'voices', 'In its time', 'comments']);
	for (const c of changes) calibredb(['set_custom', 'voices', String(c.book), c.next]);
	console.log('Done. Upload the library to show them.');
}

const [mode, library, flag] = process.argv.slice(2);
if (mode === 'build' && library) build(library);
else if (mode === 'check') check(library);
else if (mode === 'write' && library) write(library, flag === '--write');
else {
	console.error('Use build <library>, check [library], or write <library> [--write].');
	process.exit(1);
}
