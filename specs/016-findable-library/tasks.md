# Tasks: A library people can find

**Input**: `specs/016-findable-library/`: spec.md (locked 2026-12-14), plan.md, research.md, data-model.md,
contracts/pages.md, quickstart.md.

**Tests**: the spec's success criteria ask for them, so each story has its own.

Paths are from the repo root. "The contract" is `contracts/pages.md`. Run only the tests a task names.

## Phase 1: Measure

- [X] T001 Measure before building (FR-020, research R2). Done 2026-12-14: 1 to 6 ms warm, about 200,000 rows a crawl (docs/PLAN.md). The plan holds. A throwaway route,
  `apps/web/src/routes/measure-016/+server.ts`, builds one page of each kind from D1 (book, the writer with most
  books, the largest shelf, home's lists, the sitemap, the address update) and returns only sizes and rows
  read, never text. Deploy to the public library from this branch (owner approved, 2026-12-14), read CPU with
  `wrangler tail`, then go back to the version that was live and check the route is gone. Record it in
  `docs/PLAN.md` ("Spike log: spec 016 T001"). Over 10 ms warm, or over 500,000 rows for one full crawl: stop and
  ask the owner.

**Checkpoint**: the numbers hold, or the plan changes.

## Phase 2: Foundations (block every story)

- [X] T002 Done 2026-12-14. Migration `apps/web/migrations/0008_findable.sql`: `writer_address (slug TEXT PRIMARY KEY, author_id TEXT
  NOT NULL, name TEXT NOT NULL, current INTEGER NOT NULL)` with an index on `author_id`, and `ALTER TABLE author_detail
  ADD COLUMN published TEXT`. Additive only.
- [X] T003 Done 2026-12-14. Reads in `apps/web/src/lib/server/pages/queries.ts`: one book, one writer with their books, one shelf, home's
  lists, and the ids for the sitemap. Reuse `apps/web/src/lib/server/opds/queries.ts` where it fits. Unlike the
  feed, a book without a file still has a page. `is_news = 0` only. Bound parameters only.
- [X] T004 Done 2026-12-14. Listing rules in `apps/web/src/lib/server/pages/listing.ts`: `openAt(vars, url, isPublic)` is true only on a
  public build whose `LISTED_AT` equals the request's host; `robotsFor(open, listed)` gives the header in the
  contract. A page is unlisted unless it's on the list (plan D6). Unit tests beside it, with the private build, a
  preview host and a missing setting.

## Phase 3: User Story 3, links keep working (P1)

**Goal**: named writer addresses that last, and true not-found answers.
**Independent test**: an old number arrives at the name; a renamed writer's old address still works.

- [X] T005 [US3] Done 2026-12-14. Done as `writer-slug.ts` (shared) and `writerParam` in `writer-address.ts`; on the private library it returns the number. `apps/web/src/lib/library/writer-address.ts`: `writerSlug(name)` using `shelfSlug`, falling back to
  `writer-<number>` when nothing is left of the name, and `writerHref(author)`, which uses the exceptions from the
  library's meta tag (`apps/web/src/lib/library/info.ts`).
- [X] T006 [US3] Done 2026-12-14. `apps/web/src/lib/server/pages/addresses.ts`: `updateAddresses(db)` with the four rules in
  data-model.md, and `findAddress(db, slug)` giving the writer, a redirect or nothing. "An address is never given
  to a different writer once used." Old numbers "are written once, on the first run".
- [X] T007 [P] [US3] Done 2026-12-14. Tests in `apps/web/tests/unit/writer-addresses.test.ts` on a local D1: first run, rename, re-add with a
  new number, two writers with one name, a reused number, a writer who left, and running twice changes nothing.
- [X] T008 [US3] Done 2026-12-14. Changed: the first page built after an upload does it, so `ingest.ts` is untouched. Call `updateAddresses` after a commit in `apps/web/src/lib/server/mirror/ingest.ts`, and once on first use when
  the table is empty. A failure must not fail the upload.
- [X] T009 [US3] Done 2026-12-14. The private library keeps numbers. Use names in links: `about/+page.svelte`, `book/[id]/+page.svelte` (`apps/web/src/routes/`), and `BookHeader`,
  `Voices`, `WriterMore`, `AuthorList` and `SearchCombobox` (`apps/web/src/lib/components/`). In
  `apps/web/src/routes/library/authors/[id]/+page.ts`, find the writer by name, then by number.
- [X] T010 [US3] Done 2026-12-14. In `apps/web/src/hooks.server.ts`, on a public library: 301 from an old writer address, and 404 with the app
  shell for a book, writer or shelf that isn't here (research R4).
- [X] T011 [US3] Done 2026-12-14. `findable.spec.ts` covers the everyday (private) build; the public one is checked on a local copy of the real library with T023's probe and a browser script. Browser tests in `apps/web/tests/e2e/`: a writer link uses the name, an old number still opens the writer, a
  made-up address shows "not found".

## Phase 4: User Stories 1 and 2, pages that say what they are (P1)

**Goal**: real text and previews on every page.
**Independent test**: read each page type with scripts off; share two links.

- [X] T012 [US1] Done 2026-12-14. Save each writer's corrected entry to `author_detail.published` in `apps/web/src/lib/server/lookups/publish.ts`,
  "including when the document itself hasn't changed". Test: a hidden place, work and relation are absent.
- [X] T013 [US1] Done 2026-12-14. Page text in `apps/web/src/lib/server/pages/text.ts`: `title`, `summary`, `path`, `image`, `body` and `listed` for each
  row of the contract. One escape function. Descriptions become plain text. Credits as the app shows them.
- [X] T014 [P] [US2] Done 2026-12-14. Head tags in `apps/web/src/lib/server/pages/head.ts`, as the contract lists them, with full addresses and a
  picture only when there is one.
- [X] T015 [P] [US1] Done 2026-12-14. The three pages' text moved into components that the server renders too. Text for `/about`, `/takedown` and `/opds-feed`, kept in one place and shared with those pages, so it can't
  differ from what they show.
- [X] T016 [US1] Done 2026-12-14. Put it in the page: places in `apps/web/src/app.html`, filled by `hooks.server.ts`, empty on other builds; the
  script mark and the rule that hides the block; `apps/web/src/routes/+layout.svelte` removes it once the app is up.
  Cached as research R2 says. If building fails, serve the page as today with `noindex`.
- [X] T017 [P] [US1] Done 2026-12-14. Unit tests in `apps/web/tests/unit/page-text.test.ts`: every page type; a book with and without a description,
  cover, year or second writer; hostile markup in every field; every title differs.
- [X] T018 [US1] Done 2026-12-14. On a local copy of the public library, 2026-12-14: 320 and 1280 px, light and dark, no findings; no flash; offline clean. A public build in the browser, seeded with the test library: scripts off, each page reads properly with no axe
  findings; scripts on, the block is gone and its facts match the page; offline, no stray text shows.

## Phase 5: User Story 4, open and close (P2)

**Goal**: one setting, off.
**Independent test**: on and off on a test deployment.

- [X] T019 [US4] Done 2026-12-14. Answered in `hooks.server.ts` before the gate rather than by a route. Replace `apps/web/static/robots.txt` with `apps/web/src/routes/robots.txt/+server.ts`, as the contract says. Check
  each training crawler's name against its company's own page, and cite it in research R5.
- [X] T020 [P] [US4] Done 2026-12-14. `apps/web/src/routes/sitemap.xml/+server.ts`: every listed address once, full addresses, the date for books only,
  404 while closed.
- [X] T021 [US4] Done 2026-12-14. Send the header from T004 in `hooks.server.ts`. Add `LISTED_AT` to `apps/web/wrangler.showcase.jsonc`, empty.
- [X] T022 [P] [US4] Done 2026-12-14. In `page-text.test.ts`. Tests in `apps/web/tests/unit/findable.test.ts`: header, robots and sitemap for private, closed, open and wrong host.

## Phase 6: Live, closed

- [X] T023 Done 2026-12-14. 600 of 600 pages pass locally, closed and open. The probe, `apps/web/scripts/test-findable.ts` with `test:findable` in `apps/web/package.json`, doing what quickstart.md
  lists, with `--open` for later. Paced, so it stays gentle on the daily limit.
- [X] T024 Done 2026-12-14. Docs: `docs/DEPLOY.md` (opening, closing, cost), `docs/DESIGN.md`, `docs/JOURNAL.md`, `docs/PLAN.md`, and a pointer in
  spec 008 R10.
- [X] T025 Done 2026-12-14 (PR 14, and PR 15 for the biographies). 600 of 600 pages live, closed. Pull request, merge, and deploy the public library from main, still closed. Run `test:findable`, `test:access` on
  both libraries, and `test:opds`. The private library needs no deploy.
- [ ] T026 Two chat apps show the right preview for a book and a writer (SC-005). The owner's hand check. Still open: the owner opened the library first.

## Phase 7: Open

- [X] T027 Done 2026-12-14 (PR 16). 600 of 600 pages live, open. After the owner says yes: set `LISTED_AT` in its own pull request, merge, deploy from main, run
  `test:findable --open` and `test:access` on both (FR-019).
- [ ] T028 A week later (from 2026-12-21): requests and rows read against the limits (SC-007), and whether any page went
  over the CPU limit and failed.
- [ ] T029 Eight weeks later (from 2027-02-08): how many writer pages are listed (SC-009).

## Dependencies

- T001 comes before everything. T002 to T004 come before the stories.
- US3 comes before US1 and US2, because page addresses go into the text and previews.
- US4 needs the pages. T025 needs everything above it. T027 needs T025, T026 and the owner.
- In parallel: T007 beside T008; T014 and T015 beside T013; T020 beside T019.

## Delivery

US3 is useful alone and can ship first. US1 and US2 make shared links show previews while the library is still closed.
Opening is T027 only.
