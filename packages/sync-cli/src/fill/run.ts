/**
 * `longshelf fill` (spec 008 FR-020 to FR-024, contracts/cli.md): builds a public library's own
 * Calibre library from the first-release list, one book at a time.
 *
 * - Never the personal library: the `private` target's folder is refused.
 * - A book already in the library (its source identifier) is skipped, so a rerun adds nothing and
 *   the owner's edits stand.
 * - Each book is fetched into its own temporary folder and added whole, or not at all.
 * - Stopping (Ctrl-C) finishes or drops the book in hand.
 */
import { existsSync, mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { addBook, CalibreError, existingSources, runCalibredb, type CalibreRunner } from './calibre-write.ts';
import { docsouthIndex, fetchDocSouth } from './docsouth.ts';
import { readFillList, type FillItem, type FillKind } from './list.ts';
import { fetchGutenberg, fetchStandardEbooks, FetchError, resolveStandardEbooks, type Http } from './sources.ts';

export interface FillOptions {
	library: string;
	list: string;
	only?: FillKind;
	dryRun?: boolean;
	/** The personal library's folder, which the fill refuses (the `private` target's library). */
	privateLibrary?: string;
	http: Http;
	docsouthZips?: string;
	run?: CalibreRunner;
	log?: (line: string) => void;
	/** True once the person asked to stop; checked between books. */
	stopping?: () => boolean;
}

export interface FillReport {
	added: { title: string; source: string }[];
	skipped: number;
	failed: { title: string; source: string; reason: string }[];
	planned: { title: string; source: string }[];
	stopped: boolean;
	unreadable: string[];
}

export class FillRefused extends Error {}

const real = (p: string) => (existsSync(p) ? realpathSync(p) : resolve(p));

/** Refuses the personal library, and a non-empty folder that isn't a Calibre library. */
export function checkTarget(library: string, privateLibrary?: string) {
	if (privateLibrary && real(library) === real(privateLibrary))
		throw new FillRefused(
			`${library} is the personal library (the "private" target). The fill only writes to a public library's own folder.`
		);
	if (existsSync(library) && readdirSync(library).length && !existsSync(join(library, 'metadata.db')))
		throw new FillRefused(
			`${library} isn't empty and isn't a Calibre library. Choose an empty folder, or the public library's own.`
		);
}

const label = (item: FillItem, id = item.ref) => `${item.kind}:${id}`;

export async function runFill(opts: FillOptions): Promise<FillReport> {
	checkTarget(opts.library, opts.privateLibrary);
	const log = opts.log ?? (() => {});
	const run = opts.run ?? runCalibredb;
	const { items: all, unreadable } = readFillList(opts.list);
	const items = opts.only ? all.filter((i) => i.kind === opts.only) : all;
	const have = existingSources(opts.library);
	const report: FillReport = { added: [], skipped: 0, failed: [], planned: [], stopped: false, unreadable };
	let index: ReturnType<typeof docsouthIndex> | null = null;

	for (const [n, item] of items.entries()) {
		if (opts.stopping?.()) {
			report.stopped = true;
			break;
		}
		log(`${n + 1}/${items.length} ${item.title.slice(0, 60)}`);
		// Standard Ebooks names a book only once it's found on the author's page.
		let id = item.ref;
		try {
			if (item.kind === 'standardebooks' && !opts.dryRun) id = await resolveStandardEbooks(item, opts.http);
		} catch (err) {
			report.failed.push({ title: item.title, source: label(item), reason: (err as Error).message });
			continue;
		}
		if (have.has(label(item, id))) {
			report.skipped++;
			continue;
		}
		if (opts.dryRun) {
			report.planned.push({ title: item.title, source: label(item, id) });
			continue;
		}
		const dir = mkdtempSync(join(tmpdir(), 'longshelf-fill-'));
		try {
			const fetched =
				item.kind === 'standardebooks'
					? await fetchStandardEbooks({ ...item, ref: id }, dir, opts.http)
					: item.kind === 'gutenberg'
						? await fetchGutenberg(item, dir, opts.http)
						: await fetchDocSouth(item, dir, opts.http, (index ??= docsouthIndex(opts.docsouthZips)));
			addBook(
				opts.library,
				{
					kind: item.kind,
					id: fetched.id,
					title: item.title,
					author: item.author,
					lang: item.lang,
					year: fetched.year,
					cover: fetched.cover,
					noCover: item.kind === 'docsouth' && !fetched.cover,
					files: fetched.files
				},
				run
			);
			have.add(label(item, fetched.id));
			report.added.push({ title: item.title, source: label(item, fetched.id) });
		} catch (err) {
			// Calibre being open stops the whole run: every later book would fail the same way.
			if (err instanceof CalibreError && /has this library open/.test(err.message)) throw err;
			if (!(err instanceof FetchError || err instanceof CalibreError)) throw err;
			report.failed.push({ title: item.title, source: label(item, id), reason: err.message });
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}
	return report;
}

/** The end-of-run report, in plain words. */
export function fillReportText(r: FillReport, library: string, dryRun = false): string {
	const lines: string[] = [];
	if (dryRun) {
		lines.push(`Would add ${r.planned.length} books to ${library}; ${r.skipped} are already there.`);
		for (const p of r.planned.slice(0, 20)) lines.push(`  ${p.title.slice(0, 70)}  (${p.source})`);
		if (r.planned.length > 20) lines.push(`  …and ${r.planned.length - 20} more.`);
		lines.push('Standard Ebooks books are found on their author pages during a real run.');
	} else {
		lines.push(`Added ${r.added.length}, skipped ${r.skipped} already there, ${r.failed.length} not added.`);
		for (const f of r.failed) lines.push(`  Not added: ${f.title.slice(0, 60)} (${f.source}): ${f.reason}`);
		if (r.failed.length) lines.push('Run again to try those; books already added are skipped.');
		if (r.stopped) lines.push('Stopped before the end. Run again to carry on where it left off.');
	}
	for (const u of r.unreadable) lines.push(`  Couldn't read this row's link: ${u}`);
	return lines.join('\n');
}
