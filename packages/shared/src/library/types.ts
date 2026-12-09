import { z } from "zod";

/** Library entities read by every screen (specs/002-redesign-and-ai/data-model.md). */

export const AuthorRefSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	/** Sort form, e.g. "Austen, Jane". Single-name authors sort as themselves. */
	sort: z.string().min(1),
});
export type AuthorRef = z.infer<typeof AuthorRefSchema>;

export const CoverSchema = z.object({
	url: z.string().min(1),
	alt: z.string(),
});

/** A passage's kind, set in the record when it's chosen, never guessed (spec 008 FR-045a). */
export const VOICE_KINDS = {
	preface: "Preface",
	sponsor: "Sponsor’s introduction",
	review: "Review",
	essay: "Essay",
	history: "Literary history",
	notice: "Notice",
} as const;

/** One quoted passage for In its time (spec 008 amendment 5, plan A5-2). Quoted, never written. */
export const VoiceSchema = z.object({
	kind: z.enum(Object.keys(VOICE_KINDS) as [keyof typeof VOICE_KINDS]),
	who: z.string().min(1),
	year: z.number().int().min(1000).max(3000),
	/** The work quoted from; for a preface, the book itself. */
	work: z.string().min(1),
	/** Its public-domain source. */
	url: z.url({ protocol: /^https$/ }),
	/** One short sourced line on authorship, e.g. "Edited by James Redpath" (FR-046). */
	note: z.string().min(1).optional(),
	/** Paragraphs, verbatim; non-adjacent sentences joined with " … " (FR-048). */
	text: z.array(z.string().min(1)).min(1),
	/** The small fixes made to the source text, each listed (FR-048). */
	fixes: z.array(z.string().min(1)).optional(),
	/**
	 * The passage's language when it isn't English, as a BCP 47 tag ("fr", "pt-BR"), so browsers
	 * offer to translate it and screen readers pronounce it (owner, 2026-12-08). Quoted as written.
	 */
	lang: z
		.string()
		.regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/)
		.optional(),
});
export type Voice = z.infer<typeof VoiceSchema>;
/** A Voices column cell: one book's passages, at least one. */
export const VoicesSchema = z.array(VoiceSchema).min(1);

export const BookSchema = z.object({
	id: z.string().min(1),
	title: z.string().min(1),
	subtitle: z.string().optional(),
	authors: z.array(AuthorRefSchema),
	cover: CoverSchema.optional(),
	description: z.string().optional(),
	series: z.object({ name: z.string(), index: z.number() }).optional(),
	/** Calibre's single-value Collection column. Read only: Longshelf never writes it. */
	collection: z.string().optional(),
	/** Calibre's multi-value Collections column, beside the single one: a book in several chosen sets. Read only. */
	collections: z.array(z.string()).optional(),
	/** Calibre's multi-value Genres column: each library keeps its own list. Read only here. */
	genres: z.array(z.string()).optional(),
	/** Calibre's long-text Voices column: In its time, in date order (spec 008 amendment 5). Read only. */
	voices: VoicesSchema.optional(),
	tags: z.array(z.string()),
	formats: z.array(z.string()),
	addedAt: z.iso.date(),
	pubYear: z.string().optional(),
	/** The book's first language in Calibre, as Calibre keeps it (ISO 639-2, e.g. "fin"). */
	language: z.string().optional(),
	publisher: z.string().optional(),
	/** Calibre's title sort, e.g. "Tale of Two Cities, A". */
	sort: z.string().optional(),
	/** 0 to 5 stars (Calibre stores 0 to 10). */
	rating: z.number().min(0).max(5).optional(),
	/** ISBN-13 digits only, from Calibre's identifiers (spec 007). */
	isbn: z
		.string()
		.regex(/^\d{13}$/)
		.optional(),
	/**
	 * The work's first-published year: from Calibre's First published column where a library keeps
	 * one (spec 008 FR-052), otherwise added in the browser from the mirror's lookups (spec 007).
	 */
	firstYear: z.string().optional(),
	/** Where a public library's edition came from, from Calibre's identifiers (spec 008). */
	source: z
		.object({
			kind: z.enum(["standardebooks", "gutenberg", "docsouth"]),
			id: z.string().min(1),
		})
		.optional(),
});
export type Book = z.infer<typeof BookSchema>;

export const SourceKindSchema = z.string().min(1); // 'this-device' | 'kobo' | another device id

export const ReadingPositionSchema = z
	.object({
		bookId: z.string().min(1),
		source: SourceKindSchema,
		/** `percent` is 0–100. */
		percent: z.number().min(0).max(100),
		chapterLabel: z.string(),
		href: z.string(),
		fraction: z.number().min(0).max(1),
		cfi: z.string().optional(),
		/** The file the CFI belongs to; another file falls back to href, then percent (spec 004 R6). */
		fileSha256: z.string().optional(),
		/** The device's own name, from the mirror (spec 004 FR-013). */
		deviceName: z.string().optional(),
		readAt: z.iso.datetime(),
		furthestHref: z.string(),
		furthestPercent: z.number().min(0).max(100),
	})
	.refine((p) => p.furthestPercent >= p.percent, {
		message: "`furthestPercent` ≥ `percent` for the same source",
	});
export type ReadingPosition = z.infer<typeof ReadingPositionSchema>;

export type ReadStatus =
	| { kind: "unread" }
	| { kind: "in-progress"; percent: number }
	| { kind: "finished" };

export const AuthorSchema = AuthorRefSchema.extend({
	lifeDates: z.string().optional(),
	/**
	 * `text` may hold several paragraphs, split by a blank line. `article` and `licence` name the
	 * Wikipedia article and its licence (spec 008 FR-027); spec 007's short bios leave them out.
	 */
	bio: z
		.object({
			text: z.string(),
			source: z.url(),
			article: z.string().optional(),
			licence: z.string().optional(),
		})
		.optional(),
	/** Places that shaped them, in year order (spec 008 FR-028). */
	places: z
		.array(
			z.object({
				year: z.string().optional(),
				/** What happened there: "Born", "Studied", "Lived", "Died". */
				label: z.string(),
				place: z.string(),
			}),
		)
		.optional(),
	/** Related writers (spec 008 FR-030): in this library by `authorId`, or out by `href`. */
	related: z
		.array(
			z.object({
				name: z.string(),
				authorId: z.string().optional(),
				href: z.url({ protocol: /^https$/ }).optional(),
				/** Why related: "Harlem Renaissance", "Influenced by Hurston". */
				note: z.string().optional(),
			}),
		)
		.optional(),
	/** Further reading (spec 008 FR-031). */
	links: z
		.array(
			z.object({ label: z.string(), href: z.url({ protocol: /^https$/ }) }),
		)
		.optional(),
	portrait: z
		.object({
			url: z.string(),
			credit: z.string(),
			licence: z.string(),
			source: z.url().optional(),
			alt: z.string(),
		})
		.optional(),
	bibliography: z.array(
		z.object({
			title: z.string(),
			year: z.string().optional(),
			ownedBookId: z.string().optional(),
			/** The work's English Wikipedia article (spec 008 FR-042). */
			href: z.url({ protocol: /^https$/ }).optional(),
		}),
	),
});
export type Author = z.infer<typeof AuthorSchema>;

export type ShelfKind = "collection" | "genre";

export interface ShelfSummary {
	kind: ShelfKind;
	id: string;
	name: string;
	count: number;
	/** Up to three cover samples for the fanned stack. */
	sample: Book[];
	/** Genres only: how many of the count are still suggestions. */
	suggested?: number;
}

export interface Shelf extends ShelfSummary {
	books: Book[];
}

export const PeriodicalIssueSchema = z.object({
	id: z.string().min(1),
	publication: z.string().min(1),
	issueDate: z.iso.date(),
	/** Display label for the date, e.g. "Sat 14 Nov" or "November". */
	issueLabel: z.string(),
	frequency: z.enum(["daily", "weekly", "monthly"]),
	status: z.enum(["new", "unread", "in-progress", "finished"]),
	percent: z.number().min(0).max(100).optional(),
	/** The issue's own cover, when the download has one. */
	cover: CoverSchema.optional(),
});
export type PeriodicalIssue = z.infer<typeof PeriodicalIssueSchema>;

export interface BookWithPositions {
	book: Book;
	/** Newest first; this device first when equal. */
	positions: ReadingPosition[];
	status: ReadStatus;
}

export interface AuthorPage {
	author: Author;
	books: BookWithPositions[];
	finishedCount: number;
}

export interface BookPage extends BookWithPositions {
	/** Plain-words details shown in the Details block. */
	details: { label: string; value: string }[];
}

export interface SyncState {
	state: "up-to-date" | "syncing" | "offline" | "attention";
	lastSync?: string;
	/** Why it needs attention: the Cloudflare Access sign-in has run out (spec 003). */
	reason?: "sign-in";
}
