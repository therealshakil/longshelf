/**
 * The fill list (spec 008 FR-021): rows of `docs/showcase/first-release.csv` with `batch = first`,
 * turned into what each source needs to fetch a book.
 *
 * Columns: batch, notable, author, title, lang, form, source, region, url.
 */
import { readFileSync } from 'node:fs';

export type FillKind = 'standardebooks' | 'gutenberg' | 'docsouth';

export interface FillItem {
	kind: FillKind;
	/**
	 * What names the book at its source. Gutenberg: the ebook number. DocSouth: `coll/slug`.
	 * Standard Ebooks: the author's path, until the book is found on the author's page
	 * (`author/book`, set by `sources.ts`).
	 */
	ref: string;
	author: string;
	title: string;
	lang: string;
	url: string;
}

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === '"' && text[i + 1] === '"') {
				field += '"';
				i++;
			} else if (c === '"') quoted = false;
			else field += c;
		} else if (c === '"') quoted = true;
		else if (c === ',') {
			row.push(field);
			field = '';
		} else if (c === '\n' || c === '\r') {
			if (c === '\r' && text[i + 1] === '\n') i++;
			row.push(field);
			rows.push(row);
			row = [];
			field = '';
		} else field += c;
	}
	if (field || row.length) {
		row.push(field);
		rows.push(row);
	}
	return rows.filter((r) => r.some((f) => f !== ''));
}

const KINDS: Record<string, FillKind> = {
	'Standard Ebooks': 'standardebooks',
	'Project Gutenberg': 'gutenberg',
	DocSouth: 'docsouth'
};

/** The source's own name for a book, from the row's link; null when the link isn't one we know. */
export function refFromUrl(kind: FillKind, url: string): string | null {
	const patterns: Record<FillKind, RegExp> = {
		standardebooks: /standardebooks\.org\/ebooks\/([a-z0-9-]+(?:\/[a-z0-9-]+)*)\/?$/,
		gutenberg: /gutenberg\.org\/ebooks\/(\d+)\/?$/,
		docsouth: /docsouth\.unc\.edu\/([a-z]+\/[a-z0-9]+)\/?/
	};
	return patterns[kind].exec(url)?.[1] ?? null;
}

/** The first-batch rows of a list, in list order. Rows with a link we can't read are reported. */
export function readFillList(path: string): { items: FillItem[]; unreadable: string[] } {
	const [header, ...rows] = parseCsv(readFileSync(path, 'utf8'));
	const col = (name: string) => {
		const i = header.indexOf(name);
		if (i < 0) throw new Error(`${path} has no "${name}" column.`);
		return i;
	};
	const c = {
		batch: col('batch'),
		author: col('author'),
		title: col('title'),
		lang: col('lang'),
		source: col('source'),
		url: col('url')
	};
	const items: FillItem[] = [];
	const unreadable: string[] = [];
	for (const r of rows) {
		if (r[c.batch] !== 'first') continue;
		const kind = KINDS[r[c.source]];
		const ref = kind ? refFromUrl(kind, r[c.url]) : null;
		if (!kind || !ref) {
			unreadable.push(`${r[c.title]} (${r[c.source]}: ${r[c.url]})`);
			continue;
		}
		items.push({
			kind,
			ref,
			author: r[c.author],
			title: r[c.title],
			lang: r[c.lang] || 'en',
			url: r[c.url]
		});
	}
	return { items, unreadable };
}
