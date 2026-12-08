# Implementation Plan: Public showcase library

**Branch**: `008-public-showcase` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-public-showcase/spec.md` (locked 2026-11-29)

Resuming note: run Spec Kit commands from this worktree (`/home/shakil/Projects/ribbon-008`). The
`setup-plan.sh` script uses the current folder, so from the main checkout it picks the wrong feature.

## Summary

The same Longshelf code, deployed a second time at `diaspora.longshelf.org` with its own D1 and R2
in the same Cloudflare account (owner ruling, research R1). A new build mode, `public`, and a gate
rule switched on by `PUBLIC_READING="1"` open reading to anyone while uploads still need the service
token, failing closed (R4, R5). Place sync, AI and author details are off there. Book files and covers
are served through the Worker with long cache lifetimes, so R2 can't bill past the Worker's daily
limit (R3), and the app shows its own resting page if the limit is reached (R2). Alerts warn the owner
before the shared daily limit (R11).

The showcase gets its own Calibre library, built by a new `longshelf fill` command in TypeScript
(owner ruling, R8) from `docs/showcase/first-release.csv`: Standard Ebooks and Gutenberg EPUBs are
downloaded gently, DocSouth texts are converted from TEI with `@xmldom/xmldom` and Calibre's
`ebook-convert`. Each book carries its source as a Calibre identifier, which the book page and About
page turn into credit (data-model). The CLI gains named targets, and every mirror remembers the
Calibre library it was first filled from and refuses any other (FR-003, FR-003a, R7).

## Technical Context

**Language/Version**: TypeScript (Node 24 for the CLI; SvelteKit 3 and Svelte 5 for the app)

**Primary Dependencies**: existing stack; one new: `@xmldom/xmldom` 0.9.12 in `packages/sync-cli`
(owner ruling R8). Calibre's `calibredb` and `ebook-convert` at run time (already required).

**Storage**: D1 `longshelf-diaspora` and R2 `longshelf-diaspora` (new, same account); one new
migration, `0007_mirror_identity.sql`, applied to both mirrors.

**Testing**: Vitest (gate, ingest identity, targets, TEI conversion, fill planning), Playwright (a
public-reading spec on a `public` build; mirror e2e for the identity refusal), the access probe in a
public variant.

**Target Platform**: Cloudflare Workers Free plan; the CLI on Linux and macOS.

**Project Type**: web app (`apps/web`) and CLI (`packages/sync-cli`), with shared types
(`packages/shared`).

**Performance Goals**: book pages and the reader as fast as on the private mirror (SC-001); a full
fill of 451 books unattended (SC-004a), about 20 minutes with the pauses (ASSUMPTION).

**Constraints**: £0 a month; fail closed; no visitor tracking; nothing on the private library's
behaviour changes except the identity check on upload.

**Scale/Scope**: 451 books, about 1 GB (ASSUMPTION); one public library now, more possible.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Calm & low-load | Pass | No sign-up, no banners, no tracking; a calm resting page at the limit; the fill resumes where it stopped. |
| II. Outcomes over ceremony | Pass | Gates are the public e2e, the access probe and the owner's phone read. |
| III. Dual interface | Pass | Visitor: the public library. Operator: `longshelf fill`, targets, the identity refusal, the alerts. |
| IV. What, not how | Pass | The spec is tool-free; choices are here and in research.md. |
| V. Adopt before building | Pass | Reuses the mirror wholesale; Calibre's converter; an existing XML library rather than a parser of our own. |
| VI. Decisions recorded | Pass | DR-0011 (copyright), DR-0015 (name); research.md records the owner's rulings on R1 and R8. No new recurring cost, so no new DR. |
| VII. Challenger before locking | Pass | Challenger in research.md (one account); the owner ruled. |
| VIII. Cite or mark assumption | Pass | Sources cited; assumptions marked, each with a checking task. |
| IX. Economy | Pass with a watched risk | £0; the shared daily limit is the risk, accepted by the owner with alerts and caching (R1, R11). |
| X. Solo-operable | Pass | One fill, one upload, one deploy script; alerts come by email. |
| XI. Honest by construction | Pass | Every book names its source and licence; no money, no tracking. |

Longshelf principles: Calibre stays the source of truth (fill writes through `calibredb`);
TypeScript everywhere (R8); one new dependency, asked and approved.

Re-check after Phase 1: no violations. Risks to watch:
- **Shared daily limit** (R1): a busy public day could stop the private library until midnight UTC.
  Watched by alerts; the cost check records how to move the public library to its own account.
- **Static assets at the limit** (R2): if they count as Worker requests, the resting page can't be
  ours at the limit. Checked in the first task.

## Project Structure

### Documentation (this feature)

```text
specs/008-public-showcase/
├── spec.md
├── plan.md                  # this file
├── research.md              # R1–R11, owner rulings, challenger
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── gate-and-ingest.md
│   └── cli.md
├── checklists/requirements.md
└── tasks.md                 # next: /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── wrangler.showcase.jsonc          # new: diaspora.longshelf.org, own D1/R2, PUBLIC_READING
├── wrangler.usage-watch.jsonc       # new, only if no dashboard alert exists (R11)
├── usage-watch.ts                   # new, same condition
├── migrations/0007_mirror_identity.sql
├── src/hooks.server.ts              # public rule wired in
├── src/lib/server/mirror/gate.ts    # the open list, fail closed (R4)
├── src/lib/server/mirror/ingest.ts  # identity check in plan() (R7)
├── src/lib/server/mirror/serve.ts   # public cache headers (contract)
├── src/lib/library/index.ts         # 'public' mode: no place sync, AI or details
├── src/routes/about/+page.svelte    # new: collection, rule, sources, takedown (FR-013)
├── src/routes/book/[id]/+page.svelte# source and licence line (FR-012)
├── src/lib/components/Resting.svelte# new: the resting page (FR-017)
├── scripts/test-access.ts           # --public variant
└── tests/e2e/public-reading.spec.ts # new

packages/shared/src/
├── library/types.ts                 # Book.source
└── library/sources.ts               # new: kind → name, link, licence

packages/sync-cli/src/
├── config.ts                        # targets, legacy flat config as "private"
├── main.ts                          # --target, `targets`, `fill`
├── calibre.ts                       # library_id; source identifiers
├── upload.ts                        # sends the library identity
└── fill/                            # new: list.ts, sources.ts, docsouth.ts (TEI → XHTML), calibre-write.ts

design-mocks/showcase.html           # new: About, resting, source credit, public shell (FR-018)
docs/DEPLOY.md                       # showcase section, cost check, alerts, identity reset
```

**Structure Decision**: no new app or package. The public library is a build mode and a second
wrangler config of `apps/web`; the fill lives in the existing CLI under `fill/`. The design catalogue
gains pages for the new components (the catalogue rule).

## Complexity Tracking

No violations to justify. The one accepted risk (shared daily limit) is the owner's ruling, recorded
in research R1.

## Amendment 2: writer pages (planned 2026-12-01)

Spec: amendment 2, locked 2026-11-30 (US5, FR-025 to FR-033, SC-008 to SC-010).
Coverage spike: `docs/PLAN.md`, "Spike log: spec 008 amendment 2" (85% by name alone; 1 in 9 wrong once the list was built).

### Summary

Spec 007's lookups code runs a second time, as its own small Worker bound to the public library's D1
and R2. It matches authors from a reviewed list instead of through Open Library, fetches more per
writer, and writes the same details document with new optional fields. The gate opens the document
and portraits to visitors. The writer page and the front page's writers row follow the approved mock.
Nothing changes for the private library: its lookups never fill the new fields, so its pages look as
they do today.

### Decisions

- **A2-1, a second lookups Worker** (settles the spec's open point). `wrangler.lookups-showcase.jsonc`
  with entry `lookups-showcase-worker.ts`, same cron every 5 minutes, bound to `longshelf-diaspora`.
  Rejected: one Worker looping over both libraries, which would share one run's request budget and
  CPU, and couple two deployments that otherwise share nothing. Cron triggers in use stay at 3 of
  the Free plan's 5 (lookups, this one, and usage-watch if T037 needs it).
- **A2-2, the reviewed list is a file in the repo.** `docs/showcase/writers.csv`: `author` (exactly as
  in `first-release.csv`, which is what `longshelf fill` writes to Calibre), `qid`, `checked` (the
  owner's initials and date, empty until checked). Public-domain writers only, so it's safe in the
  public repo. A TypeScript script turns it and the CSV's HathiTrust rows into
  `apps/web/src/lib/server/lookups/showcase-writers.json` (`{ name: { qid, scans: [title] } }`), which
  the showcase Worker imports. A unit test fails if the JSON and the CSVs disagree. Only rows with
  `checked` set are used, so no unchecked match reaches a page (FR-026, SC-009).
  Rejected: Calibre author links (calibredb can't set them), name search at run time (the spike's
  1 in 9).
- **A2-3, a writer-by-writer run** (`showcase-run.ts`; first planned as a mode of `runLookups`,
  changed while building because spec 007's queue is per book and only queues books with ISBNs).
  Each Calibre author whose exact name is on the list is looked up by its item; names not on the
  list get one `unmatched` row and no requests. `author_detail.wikidata` holds the item. A failed
  lookup comes round again in a day. No migration: 0006's tables already exist in the public D1.
- **A2-4, requests per writer: 5,** within the run budget of 10, so 2 writers a run and about 5 hours
  for the first 123. One SPARQL query for facts (P569, P570, P19, P20, P69 and P551 with P580/P582
  years, P244 LoC, P1938 Gutenberg author, P3430 SNAC, the English article) and works (P800 plus items
  with P50 = the writer, with P577); one for related writers (shared P135 movement, P737 both ways,
  `LIMIT 30`, each with its English article and whether its QID is in the reviewed list); one
  Wikipedia `action=query&prop=extracts|pageimages&exintro&explaintext` for the whole introduction and
  lead image; Commons licence; the photo. English Wikipedia only (101 of 105 matched writers have it).
- **A2-5, not-here reasons, worked out at publish time** from the work's first year and the writer's
  death year, so they move with the calendar (FR-029):
  a title matching one of the writer's HathiTrust scans → "a scan, waiting to be made readable";
  first published 1931 to 1977 → "free in the US by <year + 96>";
  published by 1930, or no year → "no free edition found yet";
  1978 on → "still in copyright".
  Titles compare after lower-casing and dropping punctuation and a leading article. Works matching a
  book here become `ownedBookId`, as today.
- **A2-6, the document grows, additively.** `AuthorDetailsSchema` gains optional
  `bio.article`, `bio.licence`, `places: { year?, label, place }[]`, `related: { name, authorId?,
  href?, note? }[]`, `links: { label, href }[]`, and `reason` on bibliography items. `version` stays 1;
  the private app ignores fields it doesn't get.
- **A2-7, the gate.** `/api/details` (GET) and `/api/portraits/` move to `PUBLIC_READS`;
  `/api/details/status` and `/api/details/enabled` stay in `PUBLIC_ABSENT` (no Settings there).
  Checked longest prefix first, so the absent pair wins. Contract `gate-and-ingest.md` updated.
- **A2-8, the writers row** picks up to 10 writers with portraits, most books here first, then by
  name; "All N writers" opens the Authors tab. Built from the catalogue and the details document the
  page already loads, so no new request.

### Constitution Check (amendment 2)

| Principle | Status | How |
|---|---|---|
| I. Calm & low-load | Pass | Sections only when found, no empty boxes; links out are named as leaving. |
| V. Adopt before building | Pass | Reuses spec 007's lookups, details document, portrait store and author page. |
| VIII. Cite or mark assumption | Pass | Every bio names its article and licence; facts credit Wikidata; the 5-hour fill is an estimate from the budget. |
| IX. Economy | Pass | £0; 288 cron runs a day, and page views make no outside request (SC-010). |
| XI. Honest by construction | Pass | Reviewed matches only; plain reasons for missing works; no store links. |

No new dependency. The open question (richer private pages) stays open; nothing here builds it.

### Source changes (amendment 2)

```text
docs/showcase/writers.csv                         # new: reviewed author → QID list
apps/web/scripts/showcase-writers.ts              # new: CSVs → showcase-writers.json
apps/web/lookups-showcase-worker.ts               # new entry, passes `reviewed`
apps/web/wrangler.lookups-showcase.jsonc          # new
apps/web/src/lib/server/lookups/
├── showcase-writers.json                         # generated
├── run.ts                                        # reviewed mode
├── wikidata.ts                                   # byItem facts, works, related
├── wikipedia.ts                                  # intro extract
└── publish.ts                                    # reasons, related links, new fields
packages/shared/src/details.ts, library/types.ts  # optional fields
apps/web/src/lib/server/mirror/gate.ts            # open list
apps/web/src/routes/library/authors/[id]/         # new sections per the mock
apps/web/src/routes/library/+page.svelte          # writers row (public only)
```

## Amendment 5: In its time (planned 2026-12-08)

Spec: amendment 5, locked 2026-12-08 (FR-044 to FR-051, SC-014 to SC-016).
Mock: option B of `design-mocks/in-its-time.html`, with the kind label (approved 2026-12-08).
Research and council: `docs/showcase/description-sources.md`.

### Summary

The 29 approved books' passages become one reviewed file in the repo. A script writes each book's
passages into a long-text Calibre column `voices`, through `calibredb`, dry run first. The uploader
reads the column into the catalogue like genres, checked by a Zod schema. The book page shows them
after About, per the mock, from the same markup in both libraries.

### Decisions

- **A5-1, the record is a file in the repo.** `docs/showcase/voices.json`, built once from the review
  page's files (`candidates.json` and `choices.json` in the showcase research folder), keyed by the
  book's source identifier (`gutenberg:23` style), not the Calibre id, so a rebuilt library keeps it.
  The texts are public domain, so it's safe in the public repo, beside `genres.json`.
- **A5-2, the shape.** Per book, an array in date order of
  `{ kind, who, year, work, url, note?, text: string[], fixes?: string[] }`.
  `kind` is one of `preface`, `sponsor`, `review`, `essay`, `history`, `notice`, shown as Preface,
  Sponsor's introduction, Review, Essay, Literary history, Notice. `text` is paragraphs, with
  non-adjacent sentences already joined by " … " (FR-048). The 21 author passages are `preface`;
  the 9 period ones get their kind from their source, set by hand and checked by the content
  reviewer (Brawley's two books, Wells Brown's The Black Man).
- **A5-3, the column.** Calibre long text (`comments` datatype), label `voices`, heading "In its time",
  made once with `calibredb add_custom_column`. The cell holds the book's array as JSON. Calibre has
  no JSON type; long text is what `#comments`-style columns are for, and the uploader never writes it.
- **A5-4, read like genres.** `calibre.ts` reads the column by label; `BookSchema` gains
  `voices: VoiceSchema[]` (optional). A cell that fails to parse or validate is dropped for that book
  and the upload names it (FR-049). About 60 KB across 29 books in the catalogue; fine at this size,
  and worth moving to a per-book file if a library grows past a few hundred books with passages.
- **A5-5, the relation words in one tested helper**, `voiceRelation(voice, book)` in
  `apps/web/src/lib/library/format.ts`, from the year and the book's `firstYear` only: an edition
  year would give a wrong gap. With no first year, the gap is left out ("Literary history,
  written in 1921").
- **A5-8, first years** (FR-052 to FR-054, added 2026-12-08). An integer column `first_published`,
  read by `calibre.ts` into `Book.firstYear`, which the publication line already uses. The sourced
  Calibre year wins over the details document's Open Library year where both exist. The record is
  `docs/showcase/first-years.json`, keyed by source identifier: `{ year, from }`, where `from`
  names the title page, the Wikipedia article or the Standard Ebooks page. Filled by a script
  that reads each book's own text for an imprint year (title page, "Entered according to Act of
  Congress", copyright line), then the matched Wikipedia introductions; every proposed year goes
  through a dry run the owner sees. The 29 In its time books go first, already sourced.
- **A5-6, the writer link.** `who` links to a writer page when the catalogue has an author with that
  exact name. No new field.
- **A5-7, the site statement** (FR-051) is static copy on the About page, added when the owner writes
  it. Nothing until then.

### Constitution Check (amendment 5)

| Principle | Status | How |
|---|---|---|
| I. Calm & low-load | Pass | One passage open, the rest behind one counted line; no section when empty. |
| V. Adopt before building | Pass | Reuses the genres path: Calibre column, uploader, catalogue, `calibredb` script. |
| VIII. Cite or mark assumption | Pass | Every passage names its writer, work, year and source link; fixes are listed. |
| IX. Economy | Pass | £0; no new request at page view, no new dependency. |
| XI. Honest by construction | Pass | Quoted verbatim, checked against the source text (SC-015); nothing generated. |

### Source changes (amendment 5)

```text
docs/showcase/voices.json                      # new: the reviewed record
apps/web/scripts/showcase-voices.ts            # new: build, check, write to Calibre
packages/shared/src/library/types.ts           # VoiceSchema, Book.voices
packages/sync-cli/src/calibre.ts               # read the voices column
apps/web/src/lib/library/format.ts             # voiceRelation
apps/web/src/lib/components/Voices.svelte      # new, per the mock
apps/web/src/routes/book/[id]/+page.svelte     # placement
apps/web/src/routes/design/voices/             # design catalogue page
docs/showcase/first-years.json                 # new: sourced first years (A5-8)
apps/web/scripts/showcase-first-years.ts       # new: propose, then write to Calibre
```
