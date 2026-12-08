import type { DetailsDocument } from "../details.ts";
import { linkOwnedWorks } from "./bibliography.ts";
import type { LibrarySource } from "./source.ts";
import { ALSO_READING_MAX } from "./source.ts";
import { bookSortKey } from "./status.ts";
import type {
	Author,
	AuthorRef,
	Book,
	BookPage,
	BookWithPositions,
	PeriodicalIssue,
	ShelfKind,
	ShelfSummary,
} from "./types.ts";

/** A read-only copy of a library's metadata (DR-0009). It carries no reading progress yet. */
export interface LibrarySnapshot {
	/** ISO time the snapshot was read. */
	readAt: string;
	books: Book[];
	/** Calibre news downloads, kept apart from books. */
	news: Book[];
}

export interface SnapshotOptions {
	now?: Date;
	/** URL of a book's readable file, or null when it has none. */
	fileUrl: (book: Book) => string | null;
	/** Author details and first-published years from the mirror's lookups (spec 007). */
	details?: DetailsDocument;
}

const DAY = 86_400_000;
const slug = (name: string) =>
	name
		.toLowerCase()
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");

const byTitle = (a: Book, b: Book) =>
	bookSortKey(a).localeCompare(bookSortKey(b));
const byAuthor = (a: Book, b: Book) =>
	(a.authors[0]?.sort ?? "").localeCompare(b.authors[0]?.sort ?? "") ||
	byTitle(a, b);
const byAdded = (a: Book, b: Book) => b.addedAt.localeCompare(a.addedAt);
const unread = (book: Book): BookWithPositions => ({
	book,
	positions: [],
	status: { kind: "unread" },
});

/** "The Paper [Sat, 14 Nov 2026]" becomes its publication and issue label. */
export function parseIssueTitle(title: string): {
	publication: string;
	label: string;
} {
	const m = /^(.*?)\s*\[([^\]]+)\]\s*$/.exec(title);
	return m
		? { publication: m[1], label: m[2] }
		: { publication: title, label: title };
}

function frequencyOf(issues: PeriodicalIssue[]): PeriodicalIssue["frequency"] {
	if (issues.length < 2) return "weekly";
	const times = issues.map((i) => Date.parse(i.issueDate));
	const gap =
		(Math.max(...times) - Math.min(...times)) / (issues.length - 1) / DAY;
	return gap <= 2 ? "daily" : gap <= 10 ? "weekly" : "monthly";
}

export function createSnapshotLibrary(
	snapshot: LibrarySnapshot,
	{ now = new Date(), fileUrl, details }: SnapshotOptions,
): LibrarySource {
	// A sourced year from Calibre's First published column wins over the lookups' (spec 008 FR-052).
	const withFirstYear = (b: Book): Book => {
		if (b.firstYear) return b;
		const firstYear = details?.works[b.id]?.firstYear;
		return firstYear ? { ...b, firstYear } : b;
	};
	const books = snapshot.books.map(withFirstYear);
	const { news } = snapshot;
	const byId = new Map([...books, ...news].map((b) => [b.id, b]));

	const authorRefs = new Map<string, AuthorRef>();
	const authorBooks = new Map<string, Book[]>();
	for (const b of books)
		for (const a of b.authors) {
			authorRefs.set(a.id, a);
			authorBooks.set(a.id, [...(authorBooks.get(a.id) ?? []), b]);
		}
	const toAuthor = (a: AuthorRef): Author => {
		const d = details?.authors[a.id];
		if (!d) return { ...a, bibliography: [] };
		return {
			...a,
			lifeDates: d.lifeDates,
			bio: d.bio,
			portrait: d.portrait,
			bibliography: linkOwnedWorks(d.bibliography, authorBooks.get(a.id) ?? []),
			// Spec 008 amendment 2: only the public library's lookups fill these.
			...(d.places ? { places: d.places } : {}),
			...(d.related ? { related: d.related } : {}),
			...(d.links ? { links: d.links } : {}),
		};
	};

	// Collections and genres both come from the library's own Calibre columns.
	const shelfMaps: Record<
		ShelfKind,
		Map<string, { name: string; books: Book[] }>
	> = {
		collection: new Map(),
		genre: new Map(),
	};
	/** Collections from the multi-value column: chosen sets, shown before the single-value ones. */
	const chosen = new Set<string>();
	const file = (kind: ShelfKind, name: string, b: Book) => {
		const id = slug(name) || name;
		const entry = shelfMaps[kind].get(id) ?? { name, books: [] };
		entry.books.push(b);
		shelfMaps[kind].set(id, entry);
	};
	for (const b of books) {
		if (b.collection) file("collection", b.collection, b);
		for (const c of new Set(b.collections ?? [])) {
			file("collection", c, b);
			chosen.add(slug(c) || c);
		}
		for (const g of new Set(b.genres ?? [])) file("genre", g, b);
	}
	const summary = (
		kind: ShelfKind,
		id: string,
		name: string,
		list: Book[],
	): ShelfSummary => ({
		kind,
		id,
		name,
		count: list.length,
		sample: stackSample(list),
	});

	const publications = new Map<string, PeriodicalIssue[]>();
	for (const b of [...news].sort(byAdded)) {
		const { publication, label } = parseIssueTitle(b.title);
		const issue: PeriodicalIssue = {
			id: b.id,
			publication,
			issueDate: b.addedAt,
			issueLabel: label,
			frequency: "weekly",
			status: "unread",
			cover: b.cover,
		};
		publications.set(publication, [
			...(publications.get(publication) ?? []),
			issue,
		]);
	}
	const periodicals = [...publications].map(([publication, list]) => {
		const frequency = frequencyOf(list);
		return {
			publication,
			frequency,
			issues: list.map((i) => ({ ...i, frequency })),
		};
	});

	return {
		async current() {
			return null;
		},
		async alsoReading(limit) {
			return [].slice(0, Math.min(limit, ALSO_READING_MAX));
		},
		async latestPeriodicals() {
			return periodicals.map((p) => p.issues[0]);
		},
		async recentlyAdded() {
			const sorted = [...books].sort(byAdded);
			const weekAgo = new Date(now.getTime() - 7 * DAY)
				.toISOString()
				.slice(0, 10);
			return {
				thisWeek: sorted.filter((b) => b.addedAt > weekAgo),
				earlier: sorted.filter((b) => b.addedAt <= weekAgo).slice(0, 12),
			};
		},
		async authors() {
			return [...authorRefs.values()]
				.sort((a, b) => a.sort.localeCompare(b.sort))
				.map((a) => ({
					author: toAuthor(a),
					bookCount: authorBooks.get(a.id)?.length ?? 0,
				}));
		},
		async author(id) {
			const ref = authorRefs.get(id);
			if (!ref) return null;
			const list = [...(authorBooks.get(id) ?? [])].sort(byTitle).map(unread);
			return { author: toAuthor(ref), books: list, finishedCount: 0 };
		},
		async shelves(kind: ShelfKind) {
			// Chosen sets first, smallest first (the shortest list is the easiest way in), then the
			// rest largest first.
			const rank = (s: ShelfSummary) => (chosen.has(s.id) ? s.count : Infinity);
			return [...shelfMaps[kind]]
				.map(([id, c]) => summary(kind, id, c.name, c.books))
				.sort(
					(a, b) =>
						rank(a) - rank(b) ||
						b.count - a.count ||
						a.name.localeCompare(b.name),
				);
		},
		async shelf(kind, id, sort) {
			const entry = shelfMaps[kind].get(id);
			if (!entry) return null;
			const order =
				sort === "author" ? byAuthor : sort === "added" ? byAdded : byTitle;
			const list = [...entry.books].sort(order);
			return { ...summary(kind, id, entry.name, list), books: list };
		},
		async allBooks() {
			return [...books].sort(byTitle);
		},
		async periodicals() {
			return periodicals;
		},
		async book(id): Promise<BookPage | null> {
			const book = byId.get(id);
			if (!book) return null;
			const added = new Date(book.addedAt).toLocaleDateString("en-GB", {
				day: "numeric",
				month: "long",
				year: "numeric",
			});
			return {
				...unread(book),
				details: [
					{
						label: "Collection",
						value:
							[
								...(book.collections ?? []),
								...(book.collection ? [book.collection] : []),
							].join(", ") || "None",
					},
					{ label: "Added", value: added },
					{ label: "Publisher", value: book.publisher ?? "Unknown" },
					{ label: "Tags", value: book.tags.join(", ") || "None" },
				],
			};
		},
		async positions() {
			return [];
		},
		async bookFileUrl(id) {
			const book = byId.get(id);
			return book ? fileUrl(book) : null;
		},
		async status() {
			return { kind: "unread" };
		},
		async syncStatus() {
			return { state: "up-to-date", lastSync: snapshot.readAt };
		},
	};
}

/**
 * The three books a shelf's stack shows: those with a cover first, so a stack reads as covers,
 * then the typeset bindings. The shelf's own order holds within each group.
 */
export function stackSample(list: Book[], n = 3): Book[] {
	return [
		...list.filter((b) => b.cover),
		...list.filter((b) => !b.cover),
	].slice(0, n);
}
