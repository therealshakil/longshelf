/**
 * Takes Project Gutenberg's generated covers out of the public library, so those books show the
 * site's own binding (owner decision and calm council, 2026-12-08). Real covers stay: the scans
 * and title pages volunteers supplied, Standard Ebooks' covers, and the Commons covers put in by
 * showcase-wikipedia.ts.
 *
 *   node scripts/showcase-covers.ts            dry run: lists the books, changes nothing
 *   node scripts/showcase-covers.ts --write    keeps a copy of each cover, then removes them
 *
 * A cover counts as generated only when the book's EPUB names it as Gutenberg's ebookmaker does,
 * "<ebook number>-cover.png", marked as the cover image, and the number is the book's own
 * Gutenberg identifier. Nothing is guessed from the picture. calibredb can set a cover but not
 * remove one, so the removal goes through Calibre's own library API (calibre-debug), which clears
 * the flag and the file together (owner, 2026-12-08). Close Calibre first. Rerun after adding
 * Gutenberg books; then upload the library. To undo, put a kept copy back with
 * `calibredb set_metadata <id> --field cover:<file>`; the EPUB still holds the original too.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { unzip } from './unzip.ts';

const LIB = process.env.LONGSHELF_SHOWCASE_LIBRARY ?? join(homedir(), 'Calibre Showcase');
const RESEARCH = join(homedir(), '.local/share/longshelf/showcase-research');
const KEPT = join(RESEARCH, 'covers-removed');
// Books whose generated cover was already replaced with a free Commons image.
const COMMONS = new Set<number>(
	JSON.parse(readFileSync(join(RESEARCH, 'wikipedia/covers-written.json'), 'utf8'))
);
const write = process.argv.includes('--write');

type Row = { id: number; title: string; path: string; epub: string | null; pg: string };
const db = new DatabaseSync(join(LIB, 'metadata.db'), { readOnly: true });
const rows = db
	.prepare(
		`SELECT b.id, b.title, b.path, i.val AS pg,
			(SELECT name FROM data d WHERE d.book = b.id AND d.format = 'EPUB') AS epub
		FROM books b JOIN identifiers i ON i.book = b.id AND i.type = 'gutenberg'
		WHERE b.has_cover = 1 ORDER BY b.id`
	)
	.all() as Row[];
db.close();

/** The EPUB's cover image, as its package document names it. */
function coverHref(file: string): string | undefined {
	const zip = unzip(file);
	const opf = [...zip.keys()].find((n) => n.endsWith('.opf'));
	if (!opf) return undefined;
	const xml = zip.get(opf)!().toString('utf8');
	const item = xml.match(/<item\b[^>]*\bproperties="[^"]*\bcover-image\b[^"]*"[^>]*>/)?.[0];
	return item?.match(/\bhref="([^"]+)"/)?.[1];
}

const generated = rows.filter((r) => {
	if (!r.epub || COMMONS.has(r.id)) return false;
	const file = join(LIB, r.path, `${r.epub}.epub`);
	if (!existsSync(file)) return false;
	const href = coverHref(file);
	return !!href && new RegExp(`(^|[_/])${r.pg}-cover\\.png$`).test(basename(href));
});

for (const r of generated) console.log(`${r.id}\t${r.title.slice(0, 70)}`);
console.log(
	`${generated.length} books show Gutenberg's generated cover (${COMMONS.size} already replaced from Commons, left as they are).`
);
if (!write) {
	console.log('Dry run: nothing changed. Add --write to remove them.');
	process.exit(0);
}

mkdirSync(KEPT, { recursive: true });
for (const r of generated) {
	const cover = join(LIB, r.path, 'cover.jpg');
	if (existsSync(cover)) copyFileSync(cover, join(KEPT, `${r.id}.jpg`));
}
const ids = generated.map((r) => r.id).join(',');
execFileSync(
	'calibre-debug',
	[
		'-c',
		`from calibre.library import db; c = db(${JSON.stringify(LIB)}).new_api; ` +
			`ids = [${ids}]; c.set_cover(dict.fromkeys(ids)); ` +
			`print(sum(c.all_field_for('cover', ids).values()), 'still have a cover')`
	],
	{ stdio: 'inherit' }
);
console.log(`Done. Copies kept in ${KEPT}. Upload the library to show it.`);
