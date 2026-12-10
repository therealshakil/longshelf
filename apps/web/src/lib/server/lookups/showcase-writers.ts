/**
 * The public library's reviewed writers (spec 008 amendment 2, FR-026, A2-2): Calibre author name
 * to Wikidata item, from `docs/showcase/writers.csv`, with the owner's checked review rows
 * (amendment 3). Only checked rows count.
 */
import type { WriterReview } from './publish.ts';

export interface ShowcaseWriter {
	qid: string;
	/** What the owner has checked to hide from, or pin on, this writer's page. */
	review?: WriterReview;
}

/**
 * FNV-1a (32 bits, hex) of a text: tells the run the review list changed. The same in Node and
 * the Worker, with no async crypto.
 */
export function fingerprint(text: string): string {
	let h = 0x811c9dc5;
	for (const byte of new TextEncoder().encode(text)) {
		h ^= byte;
		h = Math.imul(h, 0x01000193) >>> 0;
	}
	return h.toString(16).padStart(8, '0');
}

export type ShowcaseWriters = Record<string, ShowcaseWriter>;

const QID = /^Q\d+$/;

/** RFC 4180 rows: quoted fields may hold commas, newlines and doubled quotes. */
export function parseCsv(text: string): Record<string, string>[] {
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
	const [head, ...body] = rows.filter((r) => r.some((f) => f !== ''));
	return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const HIDE_FIELDS = { related: 'related', place: 'places', work: 'works' } as const;

/**
 * Checked rows of `docs/showcase/writer-review.csv` (author, action, field, value, reason,
 * checked), by author (amendment 3, FR-037). `hide` takes related, place, work or description;
 * `pin` takes related, and pins keep their row order.
 */
export function parseReviews(csv: string): Record<string, WriterReview> {
	const out: Record<string, WriterReview> = {};
	for (const r of parseCsv(csv)) {
		if (!r.checked?.trim()) continue;
		const review = (out[r.author] ??= {});
		const where = `writer-review.csv: ${r.author}, ${r.action} ${r.field}`;
		if (r.action === 'pin' && r.field === 'related') review.pin = [...(review.pin ?? []), r.value];
		else if (r.action === 'hide' && r.field === 'description') review.description = true;
		else if (r.action === 'hide' && r.field in HIDE_FIELDS) {
			const key = HIDE_FIELDS[r.field as keyof typeof HIDE_FIELDS];
			review[key] = [...(review[key] ?? []), r.value].sort();
		} else throw new Error(`${where}: not a known action and field`);
	}
	return out;
}

export function buildShowcaseWriters(writersCsv: string, reviewCsv = ''): ShowcaseWriters {
	const reviews = reviewCsv ? parseReviews(reviewCsv) : {};
	const out: ShowcaseWriters = {};
	for (const r of parseCsv(writersCsv).sort((a, b) => a.author.localeCompare(b.author, 'en'))) {
		if (!r.checked.trim() || !QID.test(r.qid)) continue;
		out[r.author] = {
			qid: r.qid,
			...(reviews[r.author] ? { review: reviews[r.author] } : {})
		};
	}
	return out;
}
