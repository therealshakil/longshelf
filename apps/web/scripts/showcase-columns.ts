/**
 * Applies the public library's curated columns to its own Calibre library, through `calibredb`
 * only (Longshelf principle 2). Close Calibre first.
 *
 * - `docs/showcase/genres.json` (book uuid → genres) → the multi-value Genres column
 * - `docs/showcase/regions.json` (book uuid → region) → the single-value Collection column
 * - `docs/showcase/collections.json` (book uuid → chosen sets) → the multi-value Collections column
 *
 *   node scripts/showcase-columns.ts "/path/to/Calibre Showcase"           dry run: lists changes
 *   node scripts/showcase-columns.ts "/path/to/Calibre Showcase" --write   writes them
 *
 * Creates a column when it's missing. Books that already match are left alone, so running it
 * again after an edit only touches what changed. Then upload the library.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const [library, flag] = process.argv.slice(2);
if (!library) {
	console.error('Give the Calibre library folder, then --write to apply.');
	process.exit(1);
}
const write = flag === '--write';
const docs = new URL('../../../docs/showcase/', import.meta.url);
const read = (file: string) => JSON.parse(readFileSync(new URL(file, docs), 'utf8'));

const COLUMNS = [
	{ label: 'genres', name: 'Genres', multiple: true, wanted: read('genres.json') },
	{ label: 'collection', name: 'Collection', multiple: false, wanted: read('regions.json') },
	{ label: 'collections', name: 'Collections', multiple: true, wanted: read('collections.json') }
] as const;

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
const same = (a: string[], b: string[]) =>
	a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');

for (const col of COLUMNS) {
	const wanted = col.wanted as Record<string, string[] | string>;
	const db = new DatabaseSync(join(library, 'metadata.db'), { readOnly: true, timeout: 5000 });
	const books = db.prepare('SELECT id, uuid, title FROM books').all() as {
		id: number;
		uuid: string;
		title: string;
	}[];
	const column = db
		.prepare(
			`SELECT id FROM custom_columns WHERE label = ? AND datatype = 'text' AND is_multiple = ?`
		)
		.get(col.label, col.multiple ? 1 : 0) as { id: number } | undefined;
	const current = new Map<number, string[]>();
	if (column)
		for (const r of db
			.prepare(
				`SELECT l.book, v.value FROM books_custom_column_${column.id}_link l
				 JOIN custom_column_${column.id} v ON v.id = l.value`
			)
			.all() as { book: number; value: string }[])
			current.set(r.book, [...(current.get(r.book) ?? []), r.value]);
	db.close();

	const changes = books.flatMap((b) => {
		const w = wanted[b.uuid];
		const next = w === undefined ? [] : Array.isArray(w) ? w : [w];
		return same(next, current.get(b.id) ?? []) ? [] : [{ ...b, next }];
	});
	const known = new Set(books.map((b) => b.uuid));
	const strays = Object.keys(wanted).filter((u) => !known.has(u));

	console.log(`\n${col.name}`);
	if (!column)
		console.log(write ? `Adding the ${col.name} column.` : `Would add the ${col.name} column.`);
	for (const c of changes) console.log(`${c.title}: ${c.next.join(', ') || '(none)'}`);
	if (strays.length) console.log(`${strays.length} rows name books not in this library.`);
	console.log(`${changes.length} of ${books.length} books ${write ? 'updated' : 'would change'}.`);

	if (!write) continue;
	if (!column)
		calibredb([
			'add_custom_column',
			...(col.multiple ? ['--is-multiple'] : []),
			col.label,
			col.name,
			'text'
		]);
	for (const c of changes) calibredb(['set_custom', col.label, String(c.id), c.next.join(',')]);
}
if (write) console.log('\nDone. Upload the library to show them.');
