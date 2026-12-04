import { describe, expect, it } from "vitest";
import { DetailsDocumentSchema } from "./details.ts";

// Spec 008 amendment 2 (A2-6): the document grows additively, so spec 007's still parse.
const spec007 = {
	version: 1,
	builtAt: "2026-11-30T10:00:00Z",
	authors: {
		a1: {
			lifeDates: "1891–1960 · American novelist",
			bio: {
				text: "One paragraph.",
				source: "https://en.wikipedia.org/wiki/Zora_Neale_Hurston",
			},
			bibliography: [{ title: "Their Eyes Were Watching God", year: "1937" }],
		},
	},
	works: {},
};

describe("details document", () => {
	it("still parses a spec 007 document", () => {
		expect(DetailsDocumentSchema.safeParse(spec007).success).toBe(true);
	});

	it("parses the public library's longer entries", () => {
		const doc = structuredClone(spec007);
		Object.assign(doc.authors.a1, {
			bio: {
				text: "First paragraph.\n\nSecond paragraph.",
				source: "https://en.wikipedia.org/wiki/Zora_Neale_Hurston",
				article: "Zora Neale Hurston",
				licence: "CC BY-SA 4.0",
			},
			places: [
				{ year: "1891", label: "Born", place: "Notasulga, Alabama" },
				{ label: "Studied", place: "Barnard College" },
			],
			related: [
				{ name: "Langston Hughes", authorId: "a2", note: "Harlem Renaissance" },
				{
					name: "Alice Walker",
					href: "https://en.wikipedia.org/wiki/Alice_Walker",
				},
			],
			links: [
				{
					label: "Wikipedia",
					href: "https://en.wikipedia.org/wiki/Zora_Neale_Hurston",
				},
			],
			bibliography: [
				{
					title: "Mules and Men",
					year: "1935",
					href: "https://en.wikipedia.org/wiki/Mules_and_Men",
				},
			],
		});
		const parsed = DetailsDocumentSchema.safeParse(doc);
		expect(parsed.success).toBe(true);
		expect(parsed.data?.authors.a1.related?.[1].href).toBe(
			"https://en.wikipedia.org/wiki/Alice_Walker",
		);
	});

	it("refuses links that aren't https, so a page never renders a script or plain-http link", () => {
		for (const href of [
			"javascript:alert(1)",
			"http://en.wikipedia.org/wiki/X",
			"not a url",
		]) {
			const related = structuredClone(spec007);
			Object.assign(related.authors.a1, { related: [{ name: "X", href }] });
			expect(DetailsDocumentSchema.safeParse(related).success).toBe(false);
			const links = structuredClone(spec007);
			Object.assign(links.authors.a1, { links: [{ label: "X", href }] });
			expect(DetailsDocumentSchema.safeParse(links).success).toBe(false);
			const works = structuredClone(spec007);
			Object.assign(works.authors.a1, { bibliography: [{ title: "X", href }] });
			expect(DetailsDocumentSchema.safeParse(works).success).toBe(false);
		}
	});
});
