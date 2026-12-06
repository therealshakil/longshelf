/**
 * Applies `docs/showcase/genres.json` (book uuid → genres) to a Calibre library's own multi-value
 * Genres column, through `calibredb` only (Longshelf principle 2). Close Calibre first.
 *
 *   node scripts/showcase-genres.ts "/path/to/Calibre Showcase"           dry run: lists changes
 *   node scripts/showcase-genres.ts "/path/to/Calibre Showcase" --write   writes them
 *
 * Creates the column (label `genres`) when it's missing. Books whose genres already match are left
 * alone, so running it again after an edit only touches what changed. Then upload the library.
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
const wanted = JSON.parse(
	readFileSync(new URL('../../../docs/showcase/genres.json', import.meta.url), 'utf8')
) as Record<string, string[]>;

const db = new DatabaseSync(join(library, 'metadata.db'), { readOnly: true, timeout: 5000 });
const books = db.prepare('SELECT id, uuid, title FROM books').all() as {
	id: number;
	uuid: string;
	title: string;
}[];
const column = db
	.prepare(
		`SELECT id FROM custom_columns WHERE label = 'genres' AND datatype = 'text' AND is_multiple = 1`
	)
	.get() as { id: number } | undefined;
const current = new Map<number, string[]>();
if (column)
	for (const r of db
		.prepare(
			`SELECT l.book, g.value FROM books_custom_column_${column.id}_link l
			 JOIN custom_column_${column.id} g ON g.id = l.value`
		)
		.all() as { book: number; value: string }[])
		current.set(r.book, [...(current.get(r.book) ?? []), r.value]);
db.close();

const same = (a: string[], b: string[]) =>
	a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');
const changes = books.flatMap((b) => {
	const next = wanted[b.uuid] ?? [];
	return same(next, current.get(b.id) ?? []) ? [] : [{ ...b, next }];
});
const known = new Set(books.map((b) => b.uuid));
const strays = Object.keys(wanted).filter((u) => !known.has(u));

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

if (!column) console.log(write ? 'Adding the Genres column.' : 'Would add the Genres column.');
for (const c of changes) console.log(`${c.title}: ${c.next.join(', ') || '(none)'}`);
if (strays.length) console.log(`${strays.length} genre rows name books not in this library.`);
console.log(`${changes.length} of ${books.length} books ${write ? 'updated' : 'would change'}.`);

if (write) {
	if (!column) calibredb(['add_custom_column', '--is-multiple', 'genres', 'Genres', 'text']);
	for (const c of changes) calibredb(['set_custom', 'genres', String(c.id), c.next.join(',')]);
	console.log('Done. Upload the library to show them.');
}
