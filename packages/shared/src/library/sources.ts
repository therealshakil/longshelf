import type { Book } from "./types.ts";

/**
 * What a book page shows about where a public library's edition came from (spec 008 FR-012).
 * Wording from the approved mock, design-mocks/showcase.html part 3.
 */
export interface SourceInfo {
	/** The source's name, e.g. "Standard Ebooks". */
	name: string;
	/** The book's page at the source. */
	url: string;
	/** The licence, in plain words. */
	licence: string;
	/** The licence's own page, when the licence is one to link (CC BY). */
	licenceUrl?: string;
	/** The credit the licence asks for, if any. */
	credit?: string;
}

type Kind = NonNullable<Book["source"]>["kind"];

const SOURCES: Record<Kind, (id: string) => SourceInfo> = {
	standardebooks: (id) => ({
		name: "Standard Ebooks",
		url: `https://standardebooks.org/ebooks/${id}`,
		licence:
			"Public domain in the US. Standard Ebooks’ own work is dedicated to the public domain (CC0).",
	}),
	gutenberg: (id) => ({
		name: "Project Gutenberg",
		url: `https://www.gutenberg.org/ebooks/${id}`,
		licence: "Public domain in the US",
	}),
	docsouth: (id) => ({
		name: "Documenting the American South",
		url: `https://web.archive.org/web/2026/https://docsouth.unc.edu/${id}/`,
		licence: "CC BY 4.0",
		licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
		credit:
			"The University Library at the University of North Carolina at Chapel Hill",
	}),
};

/** The source of a book, or null when it has none (the private library's books). */
export function sourceInfo(source: Book["source"]): SourceInfo | null {
	if (!source) return null;
	const make = SOURCES[source.kind];
	return make ? make(source.id) : null;
}
