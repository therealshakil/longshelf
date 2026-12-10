import { describe, expect, it } from "vitest";
import { sourceInfo } from "./sources.ts";

describe("sourceInfo (spec 008 FR-012)", () => {
	it("links each source to the book's own page", () => {
		expect(
			sourceInfo({ kind: "standardebooks", id: "w-e-b-du-bois/the-souls-of-black-folk" })?.url,
		).toBe("https://standardebooks.org/ebooks/w-e-b-du-bois/the-souls-of-black-folk");
		expect(sourceInfo({ kind: "gutenberg", id: "202" })?.url).toBe(
			"https://www.gutenberg.org/ebooks/202",
		);
		expect(sourceInfo({ kind: "docsouth", id: "neh/brownbox" })?.url).toBe(
			"https://web.archive.org/web/2026/https://docsouth.unc.edu/neh/brownbox/",
		);
	});

	it("gives DocSouth books the UNC CC BY credit, and the others none", () => {
		const ds = sourceInfo({ kind: "docsouth", id: "neh/brownbox" });
		expect(ds?.licence).toBe("CC BY 4.0");
		expect(ds?.licenceUrl).toBe("https://creativecommons.org/licenses/by/4.0/");
		expect(ds?.credit).toBe(
			"The University Library at the University of North Carolina at Chapel Hill",
		);
		expect(sourceInfo({ kind: "gutenberg", id: "202" })?.credit).toBeUndefined();
	});

	it("is null for a book with no source, or an unknown one", () => {
		expect(sourceInfo(undefined)).toBeNull();
		expect(sourceInfo({ kind: "elsewhere", id: "x" } as never)).toBeNull();
	});
});
