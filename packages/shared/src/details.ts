import { z } from "zod";
import { AuthorSchema } from "./library/types.ts";

/**
 * Author details and first-published years from the lookups Worker (spec 007,
 * contracts/details-api.md). Kept apart from the Calibre catalogue (FR-008).
 */

export const AuthorDetailsSchema = AuthorSchema.pick({
	lifeDates: true,
	bio: true,
	portrait: true,
	bibliography: true,
	// Spec 008 amendment 2 (A2-6): filled only by the public library's lookups. Optional, so
	// spec 007 documents still parse and `version` stays 1.
	places: true,
	related: true,
	links: true,
});
export type AuthorDetails = z.infer<typeof AuthorDetailsSchema>;

export const DetailsDocumentSchema = z.object({
	version: z.literal(1),
	builtAt: z.iso.datetime(),
	/** Keyed by Calibre author id. */
	authors: z.record(z.string(), AuthorDetailsSchema),
	/** Keyed by book uuid; only books whose first year differs from the edition's. */
	works: z.record(z.string(), z.object({ firstYear: z.string() })),
});
export type DetailsDocument = z.infer<typeof DetailsDocumentSchema>;

export const DetailsStatusSchema = z.object({
	enabled: z.boolean(),
	authorsWithDetails: z.number().int().min(0),
	authorsTotal: z.number().int().min(0),
	booksWaiting: z.number().int().min(0),
	lastRunAt: z.iso.datetime().optional(),
	/** Sources resting after a 429 or an outage. */
	resting: z.array(z.string()),
});
export type DetailsStatus = z.infer<typeof DetailsStatusSchema>;

export const EnabledRequestSchema = z.object({ enabled: z.boolean() });
