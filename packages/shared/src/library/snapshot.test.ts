import { describe, expect, it } from "vitest";
import type { DetailsDocument } from "../details.ts";
import {
	createSnapshotLibrary,
	stackSample,
	type LibrarySnapshot,
} from "./snapshot.ts";
import type { Book } from "./types.ts";

const austen = { id: "a1", name: "Jane Austen", sort: "Austen, Jane" };
const book = (id: string, title: string, pubYear: string): Book => ({
	id,
	title,
	authors: [austen],
	tags: [],
	formats: ["EPUB"],
	addedAt: "2026-11-20",
	pubYear,
});
const snapshot: LibrarySnapshot = {
	readAt: "2026-11-29T12:00:00Z",
	books: [
		book("pp", "Pride and Prejudice", "2003"),
		book("emma", "Emma", "1815"),
	],
	news: [],
};
const details: DetailsDocument = {
	version: 1,
	builtAt: "2026-11-29T12:00:00Z",
	authors: {
		a1: {
			lifeDates: "1775–1817 · English novelist",
			bio: {
				text: "Jane Austen was an English novelist.",
				source: "https://en.wikipedia.org/wiki/Jane_Austen",
			},
			portrait: {
				url: "/api/portraits/abc",
				credit: "Cassandra Austen",
				licence: "Public domain",
				alt: "Portrait of Jane Austen",
			},
			bibliography: [
				{ title: "Pride and Prejudice", year: "1813" },
				{ title: "Persuasion", year: "1817" },
			],
		},
	},
	works: { pp: { firstYear: "1813" } },
};
const fileUrl = () => null;

describe("createSnapshotLibrary with details (spec 007)", () => {
	it("fills the author page and links the works the owner has", async () => {
		const page = await createSnapshotLibrary(snapshot, {
			fileUrl,
			details,
		}).author("a1");
		expect(page?.author).toMatchObject({
			lifeDates: "1775–1817 · English novelist",
			bio: { source: "https://en.wikipedia.org/wiki/Jane_Austen" },
			portrait: { url: "/api/portraits/abc" },
		});
		expect(page?.author.bibliography).toEqual([
			{ title: "Pride and Prejudice", year: "1813", ownedBookId: "pp" },
			{ title: "Persuasion", year: "1817" },
		]);
	});

	it("gives a book its first-published year", async () => {
		const lib = createSnapshotLibrary(snapshot, { fileUrl, details });
		expect((await lib.book("pp"))?.book.firstYear).toBe("1813");
		expect((await lib.book("emma"))?.book.firstYear).toBeUndefined();
	});

	it("without details, pages are as before", async () => {
		const lib = createSnapshotLibrary(snapshot, { fileUrl });
		const page = await lib.author("a1");
		expect(page?.author).toEqual({ ...austen, bibliography: [] });
		expect((await lib.book("pp"))?.book.firstYear).toBeUndefined();
	});
});

describe("createSnapshotLibrary genres (a library’s own Genres column)", () => {
	const lib = createSnapshotLibrary(
		{
			readAt: "2026-12-06T00:00:00Z",
			books: [
				{
					...book("pp", "Pride and Prejudice", "1813"),
					genres: ["Romance", "Classics"],
				},
				{ ...book("emma", "Emma", "1815"), genres: ["Romance"] },
				book("none", "Untagged", "1900"),
			],
			news: [],
		},
		{ fileUrl },
	);

	it("lists one shelf per genre, largest first, with no suggested count", async () => {
		const shelves = await lib.shelves("genre");
		expect(shelves.map((s) => [s.id, s.name, s.count])).toEqual([
			["romance", "Romance", 2],
			["classics", "Classics", 1],
		]);
		expect(shelves[0].suggested).toBeUndefined();
	});

	it("opens a genre shelf sorted by title", async () => {
		const shelf = await lib.shelf("genre", "romance", "title");
		expect(shelf?.books.map((b) => b.id)).toEqual(["emma", "pp"]);
		expect(await lib.shelf("genre", "missing", "title")).toBeNull();
	});
});

describe("createSnapshotLibrary chosen collections (multi-value)", () => {
	const lib = createSnapshotLibrary(
		{
			readAt: "2026-12-06T00:00:00Z",
			books: [
				{
					...book("pp", "Pride and Prejudice", "1813"),
					collection: "Europe",
					collections: ["Start here", "Most read"],
				},
				{
					...book("emma", "Emma", "1815"),
					collection: "Europe",
					collections: ["Most read"],
				},
				{ ...book("per", "Persuasion", "1817"), collection: "Europe" },
			],
			news: [],
		},
		{ fileUrl },
	);

	it("puts a book in several collections, chosen sets first and smallest first", async () => {
		const shelves = await lib.shelves("collection");
		expect(shelves.map((s) => [s.name, s.count])).toEqual([
			["Start here", 1],
			["Most read", 2],
			["Europe", 3],
		]);
	});

	it("lists every collection a book is in on its page", async () => {
		const page = await lib.book("pp");
		expect(page?.details.find((d) => d.label === "Collection")?.value).toBe(
			"Start here, Most read, Europe",
		);
	});
});

describe("stackSample: covers first in a stack", () => {
	const covered = (id: string): Book => ({
		...book(id, id, "1900"),
		cover: { url: `/c/${id}`, alt: "" },
	});
	it("takes books with covers first, keeping the shelf order in each group", () => {
		const list = [
			book("a", "A", "1900"),
			covered("b"),
			book("c", "C", "1900"),
			covered("d"),
		];
		expect(stackSample(list).map((b) => b.id)).toEqual(["b", "d", "a"]);
	});
	it("fills with bindings when too few books have covers", () => {
		expect(stackSample([book("a", "A", "1900")]).map((b) => b.id)).toEqual([
			"a",
		]);
	});
});
