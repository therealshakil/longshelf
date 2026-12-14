/**
 * Writers' named addresses (spec 016 R3, data-model.md). A small table remembers every address a
 * writer has had, so a rename in Calibre, a re-added writer and the old numbered links all still
 * lead to the right person. An address is never given to a different writer once used.
 */
import { writerSlug } from '#lib/library/writer-slug.ts';

interface Row {
	slug: string;
	author_id: string;
	name: string;
	current: number;
}

interface Writer {
	id: string;
	name: string;
}

/** A writer who has an address: their current row and the older ones that lead to it. */
interface Person {
	id: string;
	name: string;
	slug: string;
	older: string[];
}

/** The number given to a writer who has left, so Calibre reusing theirs can't mix the two up. */
const GONE = 'gone:';

const writersIn = async (db: D1Database): Promise<Writer[]> =>
	(
		await db
			.prepare(
				`SELECT json_extract(a.value, '$.id') AS aid, MIN(json_extract(a.value, '$.name')) AS name
				 FROM book b, json_each(b.metadata, '$.authors') a WHERE b.is_news = 0
				 GROUP BY aid ORDER BY CAST(aid AS INTEGER), aid`
			)
			.all<{ aid: string; name: string }>()
	).results.map((r) => ({ id: String(r.aid), name: r.name }));

/**
 * Brings the table up to date with this catalogue, and notes that it has. Running it again, or twice
 * at once, changes nothing.
 */
export async function updateAddresses(db: D1Database, catalogue: string): Promise<void> {
	const writers = await writersIn(db);
	const rows = (
		await db.prepare('SELECT slug, author_id, name, current FROM writer_address').all<Row>()
	).results;
	const before = new Map(rows.map((r) => [r.slug, r]));
	const people: Person[] = rows
		.filter((r) => r.current)
		.map((r) => ({
			id: r.author_id,
			name: r.name,
			slug: r.slug,
			older: rows.filter((o) => !o.current && o.author_id === r.author_id).map((o) => o.slug)
		}));

	const taken = new Set(before.keys());
	const free = (base: string) => {
		let slug = base;
		for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
		taken.add(slug);
		return slug;
	};

	const waiting = new Map(writers.map((w) => [w.id, w]));
	const settled = new Set<Person>();
	const settle = (p: Person, w: Writer) => {
		p.id = w.id;
		p.name = w.name;
		settled.add(p);
		waiting.delete(w.id);
	};
	// 1. Same number and name.
	for (const p of people) {
		const w = waiting.get(p.id);
		if (w?.name === p.name) settle(p, w);
	}
	// 2. Same name under a new number: the writer was re-added.
	for (const p of people) {
		if (settled.has(p)) continue;
		const w = [...waiting.values()].find((x) => x.name === p.name);
		if (w) settle(p, w);
	}
	// 3. Same number, new name: a rename. The old address leads to the new one.
	for (const p of people) {
		const w = settled.has(p) ? undefined : waiting.get(p.id);
		if (!w) continue;
		const base = writerSlug(w);
		if (base !== writerSlug(p)) {
			const own = p.older.includes(base);
			p.older = [...p.older.filter((s) => s !== base), p.slug];
			p.slug = own ? base : free(base);
		}
		settle(p, w);
	}
	// 4. Writers who left keep their address, which answers "not found" until they're back.
	for (const p of people) if (!settled.has(p)) p.id = GONE + p.slug;
	// 5. New writers. On the first run their numbers are kept too, as the addresses used until now.
	const numbers = rows.length ? [] : writers.map((w) => w.id);
	for (const n of numbers) taken.add(n);
	for (const w of waiting.values())
		people.push({
			id: w.id,
			name: w.name,
			slug: free(writerSlug(w)),
			older: numbers.length ? [w.id] : []
		});

	const after: Row[] = people.flatMap((p) => [
		{ slug: p.slug, author_id: p.id, name: p.name, current: 1 },
		...p.older.map((slug) => ({ slug, author_id: p.id, name: p.name, current: 0 }))
	]);
	const changed = after.filter((r) => {
		const b = before.get(r.slug);
		return !b || b.author_id !== r.author_id || b.name !== r.name || b.current !== r.current;
	});
	const save = db.prepare(
		`INSERT INTO writer_address (slug, author_id, name, current) VALUES (?, ?, ?, ?)
		 ON CONFLICT (slug) DO UPDATE SET
		   author_id = excluded.author_id, name = excluded.name, current = excluded.current`
	);
	await db.batch([
		...changed.map((r) => save.bind(r.slug, r.author_id, r.name, r.current)),
		db
			.prepare(
				`INSERT INTO writer_address_state (id, catalogue) VALUES (1, ?)
				 ON CONFLICT (id) DO UPDATE SET catalogue = excluded.catalogue`
			)
			.bind(catalogue)
	]);
}

/** Who an address leads to, and the address they have now. Null when it was never given. */
export async function findAddress(
	db: D1Database,
	slug: string
): Promise<{ id: string; slug: string } | null> {
	return db
		.prepare(
			`SELECT c.author_id AS id, c.slug AS slug FROM writer_address a
			 JOIN writer_address c ON c.author_id = a.author_id AND c.current = 1 WHERE a.slug = ?`
		)
		.bind(slug)
		.first<{ id: string; slug: string }>();
}

/**
 * Every writer's current address by number, for this catalogue. The first page built after an upload
 * brings the table up to date, so uploads need to know nothing about it.
 */
export async function addressBook(
	db: D1Database,
	catalogue: string
): Promise<Map<string, { slug: string; name: string }>> {
	const state = await db
		.prepare('SELECT catalogue FROM writer_address_state WHERE id = 1')
		.first<{ catalogue: string }>();
	if (state?.catalogue !== catalogue) await updateAddresses(db, catalogue);
	const { results } = await db
		.prepare('SELECT author_id, slug, name FROM writer_address WHERE current = 1')
		.all<{ author_id: string; slug: string; name: string }>();
	return new Map(
		results
			.filter((r) => !r.author_id.startsWith(GONE))
			.map((r) => [r.author_id, { slug: r.slug, name: r.name }])
	);
}

/** The addresses the app can't work out from the name alone; usually none. */
export function exceptions(
	book: Map<string, { slug: string; name: string }>
): Record<string, string> | undefined {
	const odd = [...book].filter(([id, w]) => w.slug !== writerSlug({ id, name: w.name }));
	return odd.length ? Object.fromEntries(odd.map(([id, w]) => [id, w.slug])) : undefined;
}
