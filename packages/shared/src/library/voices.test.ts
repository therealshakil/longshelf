import { describe, expect, it } from "vitest";
import { VOICE_KINDS, VoiceSchema } from "./types.ts";

const brawley = {
	kind: "history",
	who: "Benjamin Brawley",
	year: 1921,
	work: "The Negro in Literature and Art in the United States",
	url: "https://www.gutenberg.org/ebooks/35063",
	text: [
		"Of the novels, “The House Behind the Cedars” is commonly given first place.",
	],
};

describe("VoiceSchema (spec 008 amendment 5)", () => {
	it("accepts a passage from the record", () => {
		expect(VoiceSchema.safeParse(brawley).success).toBe(true);
		expect(
			VoiceSchema.safeParse({
				...brawley,
				note: "Edited by James Redpath",
				fixes: ["a space"],
			}).success,
		).toBe(true);
	});

	it("refuses an unknown kind, empty text or a plain-http source", () => {
		expect(VoiceSchema.safeParse({ ...brawley, kind: "summary" }).success).toBe(
			false,
		);
		expect(VoiceSchema.safeParse({ ...brawley, text: [] }).success).toBe(false);
		expect(VoiceSchema.safeParse({ ...brawley, text: [""] }).success).toBe(
			false,
		);
		expect(
			VoiceSchema.safeParse({ ...brawley, url: "http://example.org/" }).success,
		).toBe(false);
	});

	it("takes a language tag for a passage quoted in its own language", () => {
		expect(VoiceSchema.safeParse({ ...brawley, lang: "pt-BR" }).success).toBe(
			true,
		);
		expect(
			VoiceSchema.safeParse({ ...brawley, lang: "Portuguese" }).success,
		).toBe(false);
	});

	it("names every kind for visitors", () => {
		expect(Object.values(VOICE_KINDS)).toEqual([
			"Preface",
			"Sponsor’s introduction",
			"Review",
			"Essay",
			"Literary history",
			"Notice",
		]);
	});
});
