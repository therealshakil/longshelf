# Tasks: Public OPDS catalogue

**Input**: `specs/009-public-opds/` — spec.md (locked 2026-12-09), plan.md, research.md, data-model.md,
contracts/opds.md, quickstart.md.

**Tests**: requested by the spec (FR-016, SC-003, SC-006), so each story has its own.

Paths are from the repo root. All feed code is in `apps/web`; "feed rules" means `contracts/opds.md`.

## Phase 1: Setup

- [X] T001 Measure first (research R1, R3; constitution IX). Done 2026-12-10: pages 1–5 ms, authors 0–1 ms, search 14–32 ms to build then 2–5 ms (docs/PLAN.md, spike log spec 009 T001); owner ruled 2026-12-10: the site's search in the Worker, index kept per isolate (research R3). Throwaway, not merged: a temporary route `apps/web/src/routes/opds/measure/+server.ts` on a branch build of the public library that (a) renders a 25-book page from D1 rows as plain XML, (b) runs the authors query over `json_each(book.metadata, '$.authors')`, (c) builds the site's search index (`createBookSearch` from `apps/web/src/lib/search/book-search.ts`) from a slim D1 query and runs one search. Deploy it with `pnpm --filter web run deploy:showcase` only after the owner's OK, read CPU per request with `wrangler tail -c apps/web/wrangler.showcase.jsonc`, cold and warm, then remove the route and redeploy. Record the numbers in `docs/PLAN.md` (new "Spike log: spec 009 T001") and pick R1/R3's rung: under 10 ms keeps the plan; over moves pages to CLI pre-rendering and/or search to a prebuilt index (R3 rung 2). The D1 `LIKE` rung needs the owner's ruling.
- [X] T002 [P] Add `@xmldom/xmldom` to `apps/web` devDependencies at the version `packages/sync-cli` uses (owner approved 2026-12-09), and set up the on-demand schema check: fetch the OPDS 1.2 RELAX NG schema from https://github.com/opds-community/specs into `apps/web/tests/opds/` (convert RNC to RNG once with `trang` if needed, research R6), and add `"test:opds"` to `apps/web/package.json` running `apps/web/scripts/opds-schema.ts`, which renders every page type from the test catalogue and runs `xmllint --noout --relaxng` on each. Done 2026-12-10: schemas saved in `apps/web/tests/opds/` (OPDS 1.2 and the Atom schema it includes); the check is `jing -c` inside `pnpm --filter web test:opds <url>` (live feed, research R6 revised), skipped with a note when jing isn't installed.

## Phase 2: Foundational (blocks every story)

- [X] T003 XML builders in `apps/web/src/lib/server/opds/xml.ts`: one `esc()` for text and attributes (`& < > " '`, and drop characters XML 1.0 forbids); `feed({kind, id, title, subtitle?, updated, links, entries, paging?})` with the four namespaces from the feed rules; `navEntry()`; `bookEntry()` with every element in the feed rules' "Book entries" table (title with subtitle after a colon; `dc:language` only when set; `dc:issued` from `firstYear` else `pubYear`; `summary` as plain text cut at 1,000 characters; one `category` per genre; `rights` and `content` from `sourceInfo()` in `packages/shared/src/library/sources.ts`; image and thumbnail links only with a cover; one `acquisition/open-access` link per file with type from `serve.ts` TYPES, `length`, and `title` "EPUB" or "Kobo EPUB (KEPUB)"). Root-relative hrefs only (R2). Export the media types from the feed rules. Done 2026-12-10. `dc:issued` gives only a known first year (spec 008 FR-054), never the edition year.
- [X] T004 D1 reads in `apps/web/src/lib/server/opds/queries.ts`: `catalogue()` (`sha256`, `committed_at` from `catalog`); `bookPage(where, order, page)` returning 25 `Book`s with their files and cover SHA, joining `book_file` so books without a file are left out ("A book with no stored file is in no feed"), `is_news = 0` only; `count(where)`; `authors(page)`, `genres()`, `collections()` with counts via `json_each` (genres from `'$.genres'`, collections from `'$.collections'` and `'$.collection'`, never `genre_suggestion`). Plain SQL, bound parameters only. Done 2026-12-10. Shelves sort as the site does (`bookSortKey`), reading ids light and only the page's rows in full.
- [X] T005 Responses in `apps/web/src/lib/server/opds/feed.ts`: `feedResponse(request, kind, render)` sets content type, `cache-control: public, max-age=300`, `etag` from catalogue SHA plus path and query, answers `304` on a matching `If-None-Match`, and keeps answers in `caches.default` keyed by SHA and URL (R5). `pageParam(url)`: missing is 1, a positive whole number passes, anything else is a 400 plain-text answer. Every error is plain text with `x-robots-tag: noindex, nofollow` and no library data. Every handler returns 404 unless `IS_PUBLIC` (R4). Done 2026-12-10, split: page logic in `pages.ts` (testable in Node), Worker-only parts in `feed.ts`. Cache key and ETag also carry the build version, so a deploy never serves the previous code's answers.
- [X] T006 Gate: add `'/opds'` to `PUBLIC_READS` in `apps/web/src/lib/server/mirror/gate.ts` (as a prefix covering `/opds` and below); private rules unchanged. Extend `apps/web/tests/unit/gate.test.ts`: anyone may `GET` and `HEAD` `/opds` paths on a public library; `POST` is refused; the private library's decisions are unchanged. Done 2026-12-10: pages outside `/api/` were already open to reads on a public library, so the gate needed no new entry; tests added.
- [X] T007 [P] Test catalogue and helpers in `apps/web/tests/unit/opds-fixtures.ts`: a D1 stand-in (Miniflare D1 via `@cloudflare/vitest-pool-workers`, as the existing server tests do) seeded with about 60 licence-free books (sample library, `packages/shared/src/sample`), some with KEPUB, one with no file, one with no cover, one DocSouth source, names in Cyrillic and with accents; and `parseFeed(xml)` with `@xmldom/xmldom` that also asserts the namespaces and `id`, `title`, `updated` present. Done 2026-12-10, using `mirrorEnv` (local D1 through wrangler).

**Checkpoint**: builders, reads and responses exist and are unit-tested in isolation.

## Phase 3: User Story 1 — add the library to a reading app and download a book (P1) MVP

**Goal**: a reading app opens `/opds`, sees the library's name and sections, opens Newest, and downloads a book.
**Independent test**: in KOReader, add the feed, open Newest, download an EPUB, open it.

- [X] T008 [US1] Start feed `apps/web/src/routes/opds/+server.ts`: navigation feed titled with `LIBRARY_NAME` and subtitled with `LIBRARY_TAGLINE` when set (`infoFromVars`, FR-010); entries Newest, Authors, Genres, Collections, each left out when the library has none (FR-004); `search` link to `/opds/opensearch.xml`. Done 2026-12-10.
- [X] T009 [US1] Newest `apps/web/src/routes/opds/new/+server.ts`: acquisition feed, newest added first, 25 a page, `first`/`previous`/`next`/`last`, `opensearch:totalResults` and `itemsPerPage`; a page past the end is an empty feed (FR-005). Done 2026-12-10.
- [X] T010 [P] [US1] Unit tests `apps/web/tests/unit/opds-start.test.ts` and `opds-new.test.ts`: start feed lists only sections with content; name and tagline from settings; Newest order and paging, empty page past the end, 400 for `page=0` and `page=x`; a book entry carries every element in the feed rules, KEPUB and EPUB both offered and named apart, DocSouth credit in `rights` and `content`, no cover links without a cover, the no-file book absent; Cyrillic and accented names survive; 304 on matching ETag. Done 2026-12-10, in `apps/web/tests/unit/opds-pages.test.ts`.
- [X] T011 [US1] e2e `apps/web/tests/e2e/opds.spec.ts` on a public build (the existing public e2e setup): fetch `/opds`, follow Newest, take the first EPUB link, download it and compare its size with the entry's `length` (FR-016). Revised 2026-12-10: the e2e setup has no public build, so the download through the feed is checked by `pnpm --filter web test:opds <url>` on a real public library (local run passes except the download, as local storage holds no files; live run at T026).

**Checkpoint**: the MVP. A reader can add the feed and download the newest books.

## Phase 4: User Story 2 — browse and search in the app (P1)

**Goal**: find any book by author, genre, collection or search.
**Independent test**: find one book three ways in a reading app.

- [X] T012 [P] [US2] Authors `apps/web/src/routes/opds/authors/+server.ts` (navigation, by sort name, each with "N books", paged 25) and `apps/web/src/routes/opds/authors/[id]/+server.ts` (acquisition, by title; 404 for an unknown id). Done 2026-12-10.
- [X] T013 [P] [US2] Genres and collections `apps/web/src/routes/opds/genres/+server.ts`, `genres/[slug]/+server.ts`, `collections/+server.ts`, `collections/[slug]/+server.ts`: slugs from `shelfSlug()` in `packages/shared/src/library/status.ts`; by title; 404 for an unknown slug. Done 2026-12-10.
- [X] T014 [US2] Search `apps/web/src/lib/server/opds/search.ts` and `apps/web/src/routes/opds/search/+server.ts`: the site's `createBookSearch` over a slim D1 query (id, title, subtitle, author names, tags), index kept per isolate with the catalogue SHA it was built from and rebuilt when it changes (or the rung T001 chose); results paged 25 in the site's order; empty `q` is an empty feed (FR-006). Done 2026-12-10, rung 1 per the owner's ruling; the site's search gained an optional limit so the feed can page past 50.
- [X] T015 [P] [US2] OpenSearch `apps/web/src/routes/opds/opensearch.xml/+server.ts`: ShortName from the library's name, `Url type` acquisition feed, template `/opds/search?q={searchTerms}`. Done 2026-12-10.
- [X] T016 [P] [US2] Unit tests `apps/web/tests/unit/opds-browse.test.ts` and `opds-search.test.ts`: authors in sort order with counts leading to their books; genres and collections are Calibre's only; unknown id or slug is 404; search returns exactly the ids the site's search returns for "douglass", "bronte" (finds Brontë), a typo of four letters or more, and a word with no match (empty feed); every page type passes `parseFeed`. Done 2026-12-10, in `opds-pages.test.ts` and `opds-search.test.ts`.
- [X] T017 [US2] Extend `apps/web/tests/e2e/opds.spec.ts`: reach the same book through its author, its genre, and a search. Revised 2026-12-10: covered by `test:opds` (author, genres, search) on a real public library.

## Phase 5: User Story 3 — a visitor finds the feed (P2)

**Goal**: an "OPDS feed" footer link to a short page about the feed (FR-015, amendment 1).
**Independent test**: follow the footer link, copy the address the page shows, paste it into a reading app.

- [X] T018 [US3] Design session (impeccable) and a mock in `design-mocks/opds.html` with the footer link; wait for the owner's OK. Done 2026-12-10: options in `design-mocks/opds-options.html`; owner chose B, with the address box fitted to its text (council).
- [X] T019 [US3] Build the page at `apps/web/src/routes/opds-feed/` (404 unless `IS_PUBLIC`), the footer link in `apps/web/src/lib/components/SiteFooter.svelte` (public row only), and the autodiscovery link in `apps/web/src/routes/+layout.svelte` when `IS_PUBLIC` (R7). Update `apps/web/src/routes/design/site-footer/`. Done 2026-12-10 at `/opds-feed`.
- [X] T020 [US3] Tests: the address on the page is the feed's (unit or e2e); the everyday (private) build's footer has no feed link and the page is 404; axe on the page. Done 2026-12-10: e2e on the everyday build (no page, link or discovery tag); on a local public build the footer link opens the page, the copy button copies the address shown, that address serves the feed, axe is clean at 1280 light and 390 dark.

## Phase 6: User Story 4 — a second public library (P3)

**Goal**: nothing in the feed is tied to Longshelf Diaspora (FR-010, FR-011).
**Independent test**: two test libraries each show only their own name and books.

- [X] T021 [US4] Unit test `apps/web/tests/unit/opds-settings.test.ts`: render the start feed and Newest with two different settings and two different test catalogues; each shows only its own name, tagline and books, and no output contains "Diaspora" unless its settings do (SC-005). Grep `apps/web/src/lib/server/opds` and `apps/web/src/routes/opds` for the library's name or address and remove any. Done 2026-12-10, in `opds-pages.test.ts` ("settings"); no library name or address in the feed code.

## Phase 7: The private library, cost, polish

- [X] T022 Private build: e2e in `apps/web/tests/e2e/opds.spec.ts` (private project) that every path in the feed rules answers 404; add `/opds`, `/opds/new`, `/opds/search?q=a` and `/opds/opensearch.xml` to the probe in `apps/web/scripts/test-access.ts`, expecting no feed with or without sign-in (FR-012, SC-006). Done 2026-12-10: `apps/web/tests/e2e/opds.spec.ts` (the everyday build isn't public: every path 404) and the probe's new paths; the live probe runs at T026.
- [X] T023 [P] Cost check in `docs/DEPLOY.md`: add feed traffic (pages cached per catalogue, files and covers immutable, the shared 100,000 requests a day) and the reading of T001's numbers (FR-013, SC-007, R5). Done 2026-12-10: `docs/DEPLOY.md`, public library step 6.
- [X] T024 Run `pnpm --filter web test:opds` (full schema check) and fix every finding (SC-003). Done 2026-12-10: jing installed; every live feed page valid OPDS 1.2. The upstream schema's address rule rejected any address with n, r or t in it (an escaping slip); fixed in our copy, noted there, and checked that it still rejects a space.
- [X] T025 Docs: `docs/PLAN.md` index row and the OPDS spike's status; `docs/JOURNAL.md` entry; `docs/DESIGN.md` gains the `/opds` routes in its routes or API section. Done 2026-12-10: PLAN row and spike heading, JOURNAL entries, DESIGN.md Cloud section.
- [X] T026 Deploy the public library with the owner's OK (`pnpm --filter web run deploy:showcase`), then the private library (`pnpm run deploy`); run the access probe against `https://library.longshelf.app`; fetch `https://diaspora.longshelf.org/opds` and validate it. Done 2026-12-10: both libraries deployed (public a686837d, private e451f7ff). `test:opds` on diaspora.longshelf.org: all checks pass, including a real EPUB download matching its listed size and the schema check. The page at /opds-feed checked live at 1280 light and 390 dark: copy works, the address serves the feed, axe clean. Private access probe: 33 checks pass, the feed paths included.
- [ ] T027 Hand check, recorded in `docs/JOURNAL.md` (quickstart): KOReader on the e-reader (time to an open book under 2 minutes, each page under 3 seconds, SC-001, SC-004), Moon+ Reader and Thorium (SC-002); a DocSouth credit visible in at least one app. The owner runs or watches the device steps.

## Dependencies

- T001 decides the rungs for T004 and T014; build nothing else until it's recorded.
- Phase 2 (T003–T007) blocks every story.
- US1 (T008–T011) is the MVP. US2 needs T003–T005 and reuses US1's entry builder; it doesn't need US1's routes.
- US3 needs only `/opds` to exist (T008). US4 needs T008 and T009.
- Phase 7 follows the stories; T026 needs everything before it; T027 needs T026.

## Parallel examples

- After T001: T002 beside T003; T007 beside T004–T006.
- US1: T010 beside T011 once T008–T009 exist.
- US2: T012, T013 and T015 together (different files); T016 once they exist.
- Phase 7: T023 beside T022 and T024.

## Implementation strategy

MVP first: T001 → Phase 2 → US1, checked by downloading through the feed. Then US2 (browse and
search), then the footer link (US3) after the owner's preview, then US4's guard, then the private
404s, cost check, deploy and the hand check.

## Amendment 1 (owner, 2026-12-10)

The footer link opens a page about the feed, not the raw feed. Owner: no setup steps, a blurb and
a link out to KOReader. Council and research in research R8. T018–T020 above are rewritten for it.
