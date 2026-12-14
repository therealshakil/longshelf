---
description: "Tasks for spec 008, public showcase library"
---

# Tasks: Public showcase library

**Input**: `specs/008-public-showcase/` (plan.md, spec.md, research.md R1–R11, data-model.md,
contracts/gate-and-ingest.md, contracts/cli.md, quickstart.md). Decisions: DR-0011 (copyright rule),
DR-0015 (name). Owner rulings 2026-11-29: same Cloudflare account with caching and alerts (R1); fill
in TypeScript with `@xmldom/xmldom` (R8).

**Tests**: included, because plan.md lists them (Vitest units, a public-reading Playwright spec, the
mirror e2e identity refusal, the access probe's public variant).

**Rules for every task**:
- Work in `/home/shakil/Projects/ribbon-008`. Use `#lib/...` imports in the app.
- One new dependency only: `@xmldom/xmldom`, exact version, in `packages/sync-cli`.
- Fail closed: anything not on the public open list is refused (contracts/gate-and-ingest.md).
- Never open, read or write the owner's personal Calibre library in a test or a fill. Test fixtures
  are licence-free: the spec 003 test library, and DocSouth texts (CC BY 4.0, credit UNC).
- Writes to Calibre go through `calibredb` (Longshelf principle 2).
- Screens follow the approved mock once T002 is approved; copy word for word from it. Colours, type
  and spacing only through the `--r-` tokens.
- A task is done when its code, any doc it changes, and its `docs/JOURNAL.md` line land together.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 to US4 from spec.md

---

## Phase 1: Setup

- [ ] T001 ((a) done 2026-12-04: no Workers usage alert, but a Monitor does the job, see R11; (c) and (d) no longer needed. (b) left.) Check what Cloudflare gives for free and record it in `specs/008-public-showcase/research.md` under R2 and R11: (a) the owner opens the dashboard's Notifications page and says whether a Workers usage notification exists for the Free plan, and turns it on if so; (b) on a preview, confirm whether requests for static assets count towards the Workers daily request total (Workers analytics before and after loading a page 20 times); (c) whether the GraphQL Analytics API returns `workersInvocationsAdaptive` for a Free account with a read-only token; (d) whether Email Routing's send-email binding works on the Free plan to the owner's verified address. Each answer with its source or the observed numbers.
- [X] T002 (Approved by the owner 2026-11-30, with amendment 2's writers row and writer's page.) Design pass with the impeccable skill (memory: impeccable for every design pass): `design-mocks/showcase.html`, light and dark, phone and desktop, licence-free data only (the first-release books). Screens: the public library home (no sign-in, no Settings, no place sync), the About page (collection, US public-domain rule, sources, takedown contact; the name and line per DR-0015), the source and licence line on a book page (a Standard Ebooks book, a Gutenberg book, a DocSouth book with the UNC CC BY credit), and the resting page ("resting until tomorrow"). Show it to the owner; build nothing visual until approved (FR-018).
- [X] T003 [P] Add `@xmldom/xmldom` at exactly `0.9.12` to `packages/sync-cli/package.json` with `pnpm --filter @longshelf/sync-cli add -E @xmldom/xmldom@0.9.12`; record it in `docs/JOURNAL.md` (owner ruling R8).
- [X] T004 [P] (Done 2026-11-30: D1 id 29a2084d-0c85-484c-8590-ec4eae210432, region WEUR; R2 bucket created.) Create the showcase's Cloudflare resources in the same account (R1, R6), with the owner: `wrangler d1 create longshelf-diaspora` and `wrangler r2 bucket create longshelf-diaspora`; note the D1 id for T009. No AI binding, no lookups Worker.

**Checkpoint**: free-plan facts known; mock approved; dependency in; resources exist.

---

## Phase 2: Foundational (blocks every story)

- [X] T005 [P] Migration `apps/web/migrations/0007_mirror_identity.sql` per data-model.md: table `mirror_identity` with `id INTEGER PRIMARY KEY CHECK (id = 1)`, `library_id TEXT NOT NULL`, `library_name TEXT`, `first_seen_at TEXT NOT NULL`. Additive only. CI applies it to the preview database as before.
- [X] T006 [P] Shared source type: add `source?: { kind: 'standardebooks' | 'gutenberg' | 'docsouth'; id: string }` to the Zod `Book` schema in `packages/shared/src/library/types.ts`; create `packages/shared/src/library/sources.ts` mapping each kind to its shown name, link pattern and licence/credit text exactly as the data-model table ("CC BY 4.0, credit: the University Library at the University of North Carolina at Chapel Hill" for `docsouth`). Unit test the three links and the unknown-kind case.
- [X] T007 [P] Build mode `public`: accept `LONGSHELF_LIBRARY=public` in `apps/web/vite.config.ts` and widen `LIBRARY_MODE` in `apps/web/src/lib/library/index.ts` to `'sample' | 'mirror' | 'public'`. `public` reads the mirror catalogue like `mirror`; `SYNCS_PLACES` is false; export `IS_PUBLIC`. SSR stays off as for `mirror`.
- [X] T008 Gate rule in `apps/web/src/lib/server/mirror/gate.ts` per contracts/gate-and-ingest.md: `allowed(path, method, who, local, publicReading)`; `publicReading` is true only when the setting is exactly `"1"`. Public: pages, static assets, `GET /api/catalog`, `/api/covers/*`, `/api/files/*` open to anyone; `/api/ingest/*` CLI only; `/api/progress`, `/api/ai/*`, `/api/details/*`, `/api/portraits/*` answer 404; anything else 403. Private: unchanged. Wire it in `apps/web/src/hooks.server.ts` from `env.PUBLIC_READING`. Unit tests in `apps/web/tests/unit/gate.test.ts`: every row of the contract table, plus `PUBLIC_READING` unset, `""`, `"true"` and `"0"` all behaving as private.
- [X] T009 (Config, scripts and test written 2026-11-29; D1 id and vars from the approved mock set 2026-11-30. takedown@longshelf.org needs Email Routing before launch, see T036.) `apps/web/wrangler.showcase.jsonc` per data-model.md: name `longshelf-diaspora`, route `diaspora.longshelf.org` (custom domain), `workers_dev: false`, D1 `longshelf-diaspora` (id from T004) and R2 `longshelf-diaspora`, `images` binding, no `ai`, vars `PUBLIC_READING: "1"`, `LIBRARY_NAME`, `LIBRARY_TAGLINE`, `TAKEDOWN_CONTACT` (values from the approved mock). Add `"deploy:showcase": "LONGSHELF_LIBRARY=public pnpm run build && wrangler d1 migrations apply longshelf-diaspora --remote -c wrangler.showcase.jsonc && wrangler deploy -c wrangler.showcase.jsonc"` to `apps/web/package.json` and `"run deploy:showcase"` passthrough in the root `package.json`. A unit test reads both wrangler configs and asserts the private one has no `PUBLIC_READING` and the showcase one has exactly `"1"`.

**Checkpoint**: a public build reads its own catalogue behind a fail-closed public gate; the identity table exists.

---

## Phase 3: User Story 1 - A visitor browses and reads a book (P1) 🎯 MVP

**Goal**: anyone reads the showcase with no sign-in; nothing personal shows; spending can't run away.

**Independent Test**: on a `public` build with the test library, a private window opens the library, a book page and the reader with no sign-in and no cookie; writes are refused; the place is kept on the device only (quickstart §3).

- [X] T010 [P] [US1] Public cache headers in `apps/web/src/lib/server/mirror/serve.ts` per the contract's caching table: covers, thumbnails, files and catalogue documents by SHA `public, max-age=31536000, immutable`; the `/api/catalog` pointer `public, max-age=300`; private deployments keep today's `private` headers. Files and covers stay served through the Worker, never a public R2 address (R3). Unit tests for both modes.
- [X] T011 [US1] Leave out personal features when `IS_PUBLIC` (FR-008, FR-009): no `/api/ai/usage` call in `apps/web/src/routes/+layout.ts` (AI false), no place sync or "further on" offer in the reader (the existing `SYNCS_PLACES` paths), no Settings link or `settings/*` routes, no author-details block, no Kobo notice. The reader still keeps its place in the visitor's own browser (FR-007).
- [X] T012 [US1] No cookies and no identity on public responses (FR-007): check `apps/web/src/hooks.server.ts` and the service worker set none; `x-robots-tag: noindex, nofollow` stays (R10).
- [ ] T013 [US1] Resting page per the approved mock: `apps/web/src/lib/components/Resting.svelte`, shown by the root layout when the catalogue request fails with a 1027 page or any 5xx (contract "At the daily limit"); downloaded books still open; no retry loop. Design catalogue page `apps/web/src/routes/design/resting/`.
- [ ] T014 [US1] Playwright `apps/web/tests/e2e/public-reading.spec.ts` on a `public` build seeded with the test library: library, book page and reader open with no sign-in and no cookie set; `POST /api/ingest/plan` without the token is refused; `/api/progress` and `/api/ai/usage` answer 404; no Settings link; the resting page shows when `/api/catalog` is made to fail (route interception). Add the build to `apps/web/playwright.config.ts` as its own project, not part of the everyday run unless fast (memory: fast tests only).
- [X] T015 [US1] Access probe public variant in `apps/web/scripts/test-access.ts`: `--public` checks reads succeed and every write path is refused (SC-002); without the flag, today's private probe, unchanged.

**Checkpoint**: the public library reads like the private one, with nothing personal and nothing writable.

---

## Phase 4: User Story 2 - The owner adds and changes books (P1)

**Goal**: the showcase has its own Calibre library, filled by `longshelf fill`, uploaded through a named target; no library can reach the wrong mirror.

**Independent Test**: quickstart §1 and §2: fill DocSouth into an empty folder twice (second run adds nothing), then the identity refusal on a preview.

### Targets and identity

- [X] T016 [P] [US2] Targets in `packages/sync-cli/src/config.ts` per data-model.md and contracts/cli.md: `targets: { <name>: { url, clientId, clientSecret, library } }`; legacy flat keys read as target `private`; `loadTarget(name)` refuses a target with no `library` with the exact message in the contract; never falls back to Calibre's last-opened library; file stays mode 0600. Unit tests: legacy file, two targets, missing library, unknown target.
- [X] T017 [US2] CLI surface in `packages/sync-cli/src/main.ts`: `--target` on `library`, `config set` and `config show`; new `longshelf targets` (secrets masked); remove `--library` from `library`. Update `USAGE` and `specs/003-library-mirror/contracts/cli.md` with a pointer to this spec's contract.
- [X] T018 [P] [US2] Library identity in `packages/sync-cli/src/calibre.ts`: read the one row of `library_id` and the folder name; read identifiers of type `standardebooks`, `gutenberg`, `docsouth` into `Book.source` beside `isbn` (spec 007). Update the test library fixture builder `packages/sync-cli/test/make-library.ts` and tests.
- [X] T019 [US2] Send `library: { id, name }` with the plan request in `packages/sync-cli/src/upload.ts`; map a 409 identity refusal to exit code 5 (`EXIT.wrongLibrary = 5` in `packages/sync-cli/src/report.ts`) with the server's message.
- [X] T020 [US2] Identity check in `plan()` in `apps/web/src/lib/server/mirror/ingest.ts` per the contract table: write the row when none; same id continues; different id → 409 with the message naming both, before the upload lock is taken; missing `library` → 400 telling the user to update the CLI. Extend the Zod plan request in `packages/shared`. Unit tests in `apps/web/tests/unit/mirror-library.test.ts`.
- [X] T021 [US2] Mirror e2e in `apps/web/tests/e2e/mirror.spec.ts`: after the test library's upload, an upload from a second test library is refused with exit 5 and nothing changes (SC-004b).

### Fill

- [X] T022 [P] [US2] `packages/sync-cli/src/fill/list.ts`: read `docs/showcase/first-release.csv` (columns `batch, notable, author, title, lang, form, source, region, url`), keep `batch = first`, map each row to `{ kind, id, author, title, lang, url }` (Standard Ebooks path, Gutenberg number, DocSouth `coll/slug` from the URL). Unit tests on a few real rows of each source.
- [X] T023 [P] [US2] `packages/sync-cli/src/fill/docsouth.ts`: TEI → XHTML with `@xmldom/xmldom`, porting the spike converter (`docs/PLAN.md` spike log): `sic` shows its `corr`; `lg`/`l` as stanzas; tables; headings by div depth; figures as images when fetched, dropped when not; the UNC credit as a colophon at the back; title, author and year from the TEI source header. Fetch figures and the `cv` cover from `web.archive.org/web/2026id_/https://docsouth.unc.edu/<coll>/<slug>/<entity>.jpg`, one at a time. Then `ebook-convert` to EPUB 3 with `--cover`, contents from h2/h3, table width CSS so the right edge doesn't clip. Unit tests on a small TEI fixture cut from `neh-brownbox-brownbox.xml` (corrections applied, stanza kept, colophon last).
- [X] T024 [P] [US2] `packages/sync-cli/src/fill/sources.ts`: Standard Ebooks EPUB from the book's download link on its page; Gutenberg EPUB from a mirror (research R9; confirm the mirror path on the first run and record it); a 2-second pause between network requests; a clear reason on any failure. Tests with a stubbed fetch.
- [X] T025 [US2] `packages/sync-cli/src/fill/calibre-write.ts`: in a temp folder, then one `calibredb add --with-library <folder>`; then `calibredb set_metadata` for the source identifier, language and tags; refuse if Calibre has the library open (the contract's message); create the library if the folder is new and empty.
- [X] T026 [US2] `longshelf fill` in `packages/sync-cli/src/main.ts` and `packages/sync-cli/src/fill/run.ts` per contracts/cli.md: refuse the `private` target's folder; skip books whose source identifier exists (reruns change nothing, the owner's edits stand); `--only`, `--dry-run`; Ctrl-C finishes or drops the book in hand; end report (added, skipped, failed with reason, book count); exit 0, or 6 when some failed (`EXIT.someFailed = 6`).
- [X] T027 [US2] Run quickstart §1 on DocSouth only into a scratch folder (never the personal library); open the result in Calibre and check Henry Box Brown's cover and colophon; record in `docs/JOURNAL.md`.

### Deploy

- [X] T028 [US2] `docs/DEPLOY.md` showcase section: resources (T004), the showcase Access setup for uploads only (a Service Auth policy for the CLI's token on `/api/ingest/*`, nothing in front of reading), the `showcase` target, `pnpm run deploy:showcase`, how to reset a mirror's identity deliberately with `wrangler d1 execute`.
- [X] T029 [US2] (Done 2026-12-04: 421 of 451 uploaded, 0 problems; the 30 not added are in `docs/JOURNAL.md`. Private identity row recorded 2026-11-30.) With the owner: create `~/Calibre Showcase`, set the `showcase` target, fill all 451 books, upload to `diaspora.longshelf.org`; record counts and time in `docs/JOURNAL.md` (SC-004a). Then upload the private library once so it gets its identity row.

**Checkpoint**: the showcase library exists and is online; crossed uploads are refused both ways.

---

## Phase 5: User Story 3 - A visitor learns what the collection is (P2)

**Goal**: an About page and a source line on every book (FR-012, FR-013).

**Independent Test**: from any page, reach About in one step; a DocSouth book page shows the UNC CC BY credit (SC-005, SC-006).

- [X] T030 [P] [US3] (Done 2026-12-05: books and writers counted live; "to 1930" became "to the 1930s", since A Long Way From Home (1937) is in. Settings reach the page as a meta tag the server hook fills in, `#lib/library/info.ts`.) `apps/web/src/routes/about/+page.svelte` per the approved mock: collection, the US public-domain rule (DR-0011), sources, takedown contact from `TAKEDOWN_CONTACT`, name and line from `LIBRARY_NAME` and `LIBRARY_TAGLINE`. Public mode only; 404 on the private library.
- [X] T031 [P] [US3] (Done 2026-12-05: in `BookHeader.svelte`; the licence words in `sources.ts` now match the mock.) Source and licence line on `apps/web/src/routes/book/[id]/+page.svelte` from `Book.source` via `packages/shared/src/library/sources.ts`, per the mock; nothing when `source` is unset (the private library).
- [X] T032 [US3] (Done 2026-12-05: in the header, with the public header from the mock: the library's name, Library · About, "Search the library", no sync status.) An About link reachable in one step from every public page (header or footer per the mock).
- [ ] T033 [US3] Design catalogue pages for the new components (the catalogue rule) and the public pages in the a11y matrix (`apps/web/tests/e2e/a11y.spec.ts`); an automated check that every book in the showcase catalogue has a `source` and every `docsouth` one renders the credit (SC-005).

---

## Phase 6: User Story 4 - The owner adds the year's newly public books (P3)

**Goal**: a candidate check for a new cutoff year (FR-015).

**Independent Test**: with the cutoff at 1931, the check lists only 1931 books by the collection's authors that aren't already in the showcase library.

- [ ] T034 [US4] `--cutoff <year>` and `--exclude-library <folder>` on the existing showcase research scripts (`docs/showcase/scripts/`, Python, already the tools that build the candidate list; this extends them rather than adding a new tool): list rows first published in that year from non-self-checking sources plus new Standard Ebooks and Gutenberg titles, leaving out books whose source identifier is already in the given Calibre library (read-only). Write `docs/showcase/candidates-<year>.csv`.
- [ ] T035 [US4] A short "Each 1 January" section in `docs/showcase/first-release.md`: run the check, pick, add to `first-release.csv` as `batch = first`, `longshelf fill`, upload.

---

## Phase 7: Polish and cost

- [ ] T036 Cost check in `docs/DEPLOY.md` (FR-016, SC-003): the allowances used (shared with the private library per R1), expected traffic, behaviour at each limit (Workers 1027 and the resting page per T001's finding; D1 and Images stop; R2 bounded by the Worker), the alert setup, and how to move the public library to its own account if the shared limit is ever hit.
- [X] T037 (Done 2026-12-04 with a dashboard Monitor, no Worker built; see R11.) Alerts (R11): if T001 found a dashboard notification, record that it's on. Otherwise build `apps/web/usage-watch.ts` with `apps/web/wrangler.usage-watch.jsonc` (hourly cron; GraphQL Analytics with a read-only token as a secret; one email a day past 60,000 requests and again past 85,000, through the Email Routing send binding) and add it to `deploy:showcase`. Unit test the thresholds.
- [ ] T038 [P] `docs/DESIGN.md` and `apps/web/DESIGN.md`: the public mode, the gate's open list, the showcase deployment, targets and identity, recorded from the shipped build.
- [x] T039 (Done 2026-12-13 on the live site, reviewed in the session against `showcase.html`, `about.html` and the later owner choices; findings in JOURNAL. The resting page isn't built yet (T013), so it wasn't reviewed.) Impeccable finish review of the public pages against the approved mock; fix what it finds.
- [ ] T040 The owner's checks: read a book on a phone at `diaspora.longshelf.org` with no sign-in; the live probes in quickstart §4 on both libraries; `docs/PLAN.md` row and `docs/JOURNAL.md` updated.

---

## Phase 8: User Story 5 - A visitor explores a writer (P1, amendment 2)

**Goal**: writer pages with bio, portrait, places, works here and not here, related writers and links; a writers row on the front page. Plan: "Amendment 2" (A2-1 to A2-8).

**Independent test**: on a public build seeded with a details document for a test author, open the author from the writers row, see portrait, dates, places and bio with their sources, open a book that is here, see a work not here yet with its reason, follow a related writer in the library and see one beyond it marked as leaving.

### The reviewed list (FR-026, SC-009)

- [X] T041 [US5] (Drafted 2026-12-01: 121 of 123 with a QID; Charles Thompson and John Thompson have no Wikidata item. Review sheet in the session scratchpad, writers-check.md.) Draft `docs/showcase/writers.csv` (`author,qid,checked`; author exactly as in `first-release.csv`, first batch only) from the coverage spike's right matches, with the 18 wrong or missing found by hand on Wikidata (each: human, born by 1935, the description fits, the English article is about the writer). A joint author, such as "William and Ellen Craft" (one Calibre author), may point to the pair's own Wikidata item. Leave `checked` empty. Add a scratch review sheet for the owner (name, QID link, description, dates), not committed.
- [X] T042 [US5] (Done 2026-12-01: 121 rows checked; Claude approved 113 from description and dates against the books, the owner approved 8, including the collection's European and Brazilian writers. Recorded per row as `claude` or `owner`.) Owner checks every row and fills `checked` (SC-009). Rows left unchecked stay out of the pages.
- [X] T043 [P] [US5] `apps/web/scripts/showcase-writers.ts` (Node 24, no new dependency): `writers.csv` rows with `checked` set plus each author's `later (scan)` titles from `first-release.csv` → `apps/web/src/lib/server/lookups/showcase-writers.json` (`{ "<author>": { "qid": "Q…", "scans": ["…"] } }`, keys sorted). Unit test `showcase-writers.test.ts`: the committed JSON equals what the script makes from the committed CSVs; every QID matches `^Q\d+$`.

### Lookups (FR-025, FR-027, FR-028, FR-030, FR-031, FR-033)

- [X] T044 [P] [US5] (Links in `related` and `links` are https only, so a page never renders a script link.) `packages/shared/src/library/types.ts` and `details.ts`: the optional fields of A2-6 (`bio.article`, `bio.licence`, `places`, `related`, `links`, bibliography `reason`); `version` stays 1. Schema test: a spec-007 document still parses.
- [X] T045 [P] [US5] (Influences are listed before movement peers, and the related query keeps its written order so it never starts from all humans; both found against the live service.) `wikidata.ts`: `factsByItem(ctx, qid)` (one SPARQL query, A2-4 facts and works, QID checked against `^Q\d+$` before it reaches the query) and `relatedByItem(ctx, qid, inLibrary: Set<string>)` (P135 shared, P737 both ways, `LIMIT 30`, English article). Parsers tested on recorded fixtures in `lookups/fixtures/` (Hurston; a writer with no movement); places keep only those with a year or a role (born, studied, lived, died), at most 6, in year order; works keep `plausibleYear`.
- [X] T046 [P] [US5] `wikipedia.ts`: `intro(ctx, title)` via `action=query&prop=extracts|pageimages&exintro=1&explaintext=1&piprop=original&redirects=1&formatversion=2`; returns paragraphs, the article URL and title, and the lead image file; `null` for a disambiguation or missing page. Fixture test.
- [X] T047 [US5] (Built as its own run, `showcase-run.ts`, not a mode of `run.ts`: spec 007's queue is per book and needs ISBNs, and the public books have none, so this run goes writer by writer over the same tables. `run.ts` is unchanged.) `run.ts` reviewed mode (A2-3): `RunEnv.reviewed`; skip the work step; QID from the map by exact author name, else `unmatched`; per writer the 5 requests of A2-4, `PER_AUTHOR` = 4 after the facts query; bio is the whole intro with `article` and `licence: "CC BY-SA 4.0"`; portrait rules unchanged (DR-0005). Without `reviewed`, behaviour is byte-for-byte today's (existing tests pass unchanged). Unit tests with a fake fetch: a matched writer, an unchecked name, a budget stop mid-writer that resumes next run.
- [X] T048 [US5] (Influences fill the related slots before movement peers; 6 in the library, 4 beyond. Works owned are linked by the app, as for spec 007.) `publish.ts`: reasons per A2-5 (pure function `notHereReason(year, scans, title, now)` with table tests: 1930, 1931 → 2027, 1977 → 2073, 1978, a scan title, no year); `related` gets `authorId` when the QID belongs to a library author, else `href` to the article; `links` in the order Wikipedia, Library of Congress, Wikidata, Project Gutenberg, SNAC, only where held.
- [X] T049 [US5] (Dry-run bundle 55 KiB.) `apps/web/lookups-showcase-worker.ts` and `apps/web/wrangler.lookups-showcase.jsonc` (A2-1): name `longshelf-diaspora-lookups`, cron `*/5 * * * *`, `workers_dev: false`, D1 and R2 `longshelf-diaspora`, `LOOKUPS_CONTACT` the repo URL; imports `showcase-writers.json`. Append `&& wrangler deploy -c wrangler.lookups-showcase.jsonc` to `deploy:showcase`. The config test (T009's) also asserts this Worker binds only the showcase D1 and R2.

### The gate (FR-033)

- [X] T050 [P] [US5] (`/api/details/` with a slash stays absent; the client already fetches the document in public mode, so index.ts needed no change.) `gate.ts` per A2-7, and `specs/008-public-showcase/contracts/gate-and-ingest.md`. Gate tests: on public, GET `/api/details` and `/api/portraits/x` allowed; `/api/details/status` and PUT `/api/details/enabled` 404; on private, unchanged. `src/lib/library/index.ts`: details on in `public` mode.

### Pages (FR-028 to FR-032), per the approved mock

- [X] T051 [US5] (Recorded in the library surface brief: code-led from the HTML mock, no image comp round; two stated departures.) Before building: an impeccable surface brief (Read mode) for the writer page and a direction contract from `design-mocks/showcase.html` part 2, recorded beside the design catalogue page.
- [X] T052 [US5] (The lower half is the `WriterMore` component, catalogued at `/design/writer-more`. "Books here", not "Her books here": no pronouns are held for writers.) `apps/web/src/routes/library/authors/[id]/+page.svelte`: the mock's order (portrait with credit, life line, bio with its citation line, books here, not here yet with reasons, life and places, related writers in and beyond the library, read more). Each section only when its field exists, so the private page is unchanged. Out-links carry the leaving-the-site mark and `rel="noopener"`. Copy word for word from the mock. Design catalogue page `apps/web/src/routes/design/writer-page/` with Hurston-shaped sample data (licence-free, from the mock).
- [X] T053 [US5] (`WritersRow`, catalogued at `/design/writers-row`; ten across by container width, not viewport, so names never collide.) Writers row on `apps/web/src/routes/library/+page.svelte`, public mode only (A2-8): horizontal scroll-snap on phones, 10 across from 64rem; "All N writers" to the Authors tab. Catalogue page `apps/web/src/routes/design/writers-row/`.
- [ ] T054 [US5] (Waits for T014, which creates `public-reading.spec.ts`.) Playwright `public-reading.spec.ts` gains the independent test above, seeding a details document; SC-010: record every request while opening the writer page and assert none leaves the origin. Writer page and writers row join the a11y matrix, light and dark.

### Fill and checks

- [ ] T055 [US5] Deploy with `pnpm run deploy:showcase` after T029's upload; watch the first fill (about 5 hours). Record in `docs/JOURNAL.md`: writers matched, with bio, with portrait, and SC-008 (at least 90% with a bio or portrait).
- [ ] T056 [US5] Owner's look at five writer pages on a phone, Hurston among them (SC-009 in practice); fold findings into T039's finish review.
- [X] T057 [US5] (Amendment 3, FR-036; done 2026-12-01.) The first lookups run of each new year (UTC) rebuilds the page data, so "Free in the US by <year>" moves on 1 January; test crosses midnight on 31 December in `lookups-showcase-run.test.ts`.
- [X] T058 [US5] (Amendment 3, FR-034; done 2026-12-01.) Related writers by tie: co-author (with the work), teacher, student, influence either way, then movement peers in the library with most books here; movement peers beyond the library dropped; 6 and 6. Hughes now leads Hurston's page as her Mule Bone co-author.
- [X] T059 [US5] (Amendment 3, FR-035; done 2026-12-01.) No reason for a work dated after the writer's death; letters (Q133492) left out of works.
- [X] T060 [US5] (Amendment 3, FR-037; done 2026-12-01.) `docs/showcase/writer-review.csv` with hide and pin rows, built into `showcase-writers.json`; a changed list rebuilds the pages on the next run.
- [ ] T061 [US5] (Amendment 3, FR-038, SC-011.) After the first fill: run the content reviewer on 20 writer pages, owner checks its proposed review rows (Hurston's eight are waiting in `writer-review.csv`), rebuild the JSON, deploy.

### Amendment 4: one writer page for both libraries (FR-039 to FR-043)

- [x] T064 Shared types: a bibliography entry gains `href` (https, the work's Wikipedia article) and loses `reason` (`packages/shared/src/library/types.ts`, `details.test.ts`).
- [x] T065 Lookups, both runs: each work's English Wikipedia article from the same SPARQL query; the writer's VIAF (P214) and Open Library author id (P648) beside the stored Library of Congress, Gutenberg and SNAC ids; one `writerLinks` helper builds Read more in FR-043's order for both runs (`wikidata.ts`, `run.ts`, `showcase-run.ts`). Existing writers get them on their next refresh.
- [x] T066 Withdraw FR-029's reasons and FR-036's yearly rebuild: `notHereReason`, the scan matching and the new-year check go (`publish.ts`, `showcase-run.ts`); T057's test goes with them.
- [x] T067 One writer page: no `IS_PUBLIC` in `library/authors/[id]/+page.svelte`; the public words; " · N finished" on the life line when there are any; `WriterMore` holds one Notable works list (owned linked with status or "Here", the rest muted with "Not here yet", titles linking out where there is an article); Read more leaves Wikidata out (credited under the bio). `WritersRow` on both front pages.
- [x] T068 Design catalogue: `design/writer-more` gains the sparse private-shaped example beside Hurston (SC-013); unit and e2e tests updated; `grep IS_PUBLIC` in `.svelte` files is empty (SC-012).

### Amendment 5: In its time (FR-044 to FR-051)

- [x] T069 [P] Shared types: `VoiceSchema` (A5-2) and an optional `voices` on `BookSchema` in `packages/shared/src/library/types.ts`, with tests: a good record passes, an unknown kind or empty text fails.
- [x] T070 [P] `apps/web/scripts/showcase-voices.ts build`: the review page's files → `docs/showcase/voices.json`, keyed by source identifier, picks joined with " … " where not adjacent, author passages as `preface`. The 9 period passages' kinds are set by hand in the file.
- [x] T071 `showcase-voices.ts check` (SC-015): every sentence, after its listed fixes, is found in the cited source text. Fails loudly, names the passage. Run once on the 29 books.
- [x] T072 Content reviewer on `voices.json`: kinds, credits, notes (Keckley), any sponsor preface. Owner looks at its findings.
- [x] T073 `calibre.ts` reads the `voices` long-text column into `Book.voices`; a bad cell is dropped and named in the upload output (FR-049). Test with the test library.
- [x] T074 [P] `voiceRelation` in `format.ts` with tests: preface signed before and after first publication, the same year, one year, 30 or more ("looking back"), no book year.
- [x] T075 `Voices.svelte` per the mock's option B: figures, credit with kind, writer link by exact name, "N more passages" disclosure with years. Book page: after About; in About's place with no "no description" line when there is no description (FR-044). No `IS_PUBLIC` (FR-050).
- [x] T076 Design catalogue page `design/voices` with the mock's four cases, light and dark; the page joins the a11y matrix (SC-016).
- [x] T077 `showcase-voices.ts write`: make the column if it's missing, then `calibredb set_custom` per book, dry run first, on the showcase library. Upload, deploy, check the 29 books (SC-014). `docs/JOURNAL.md` and the `docs/PLAN.md` row.
- [x] T078 Impeccable finish review of the live book page against the mock; fix what it finds.
- [ ] T079 (Waits for the owner's words.) The site statement on the About page (FR-051).
- [x] T080 [P] `calibre.ts` reads the `first_published` integer column into `Book.firstYear`; the sourced Calibre year wins over the details document's. `publicationLine` says "This edition" for a book with a source and no first year (FR-054). Tests.
- [x] T081 `apps/web/scripts/showcase-first-years.ts propose`: imprint years from each book's own text, then the matched Wikipedia introductions, into a review list; `docs/showcase/first-years.json` starts with the 29 In its time books, already sourced.
- [x] T082 Owner looks at the proposed years (dry run); accepted rows join `first-years.json`.
- [x] T083 `showcase-first-years.ts write`: make the column if missing, `calibredb set_custom`, dry run first. Upload with T077. Check SC-017 on the live catalogue.
- [x] T084 Takedown page at `/takedown` and its footer link (FR-013), from the approved mock `design-mocks/takedown.html`; About's hidden section removed. Both show only when `TAKEDOWN_CONTACT` is set.
- [ ] T085 Email Routing for `takedown@longshelf.org` (waits for the owner's forwarding address and their click on Cloudflare's verification link), a test message, then set `TAKEDOWN_CONTACT` in `apps/web/wrangler.showcase.jsonc` and deploy.

---

## Dependencies

- Phase 1 → Phase 2 → stories. T002 (mock) blocks T013, T030, T031, T032 only; everything else can start once Phase 2 is in.
- US1 (Phase 3) and US2 (Phase 4) are independent after Phase 2; both are needed for a live site (T029 uploads into what US1 serves).
- US3 needs T002 and T006. US4 needs T029's library to exclude from.
- Phase 7 after US1–US3. T036 needs T001; T037 needs T001.
- US5 (Phase 8): T041 → T042 → T043. T044, T045, T046, T050 can start now; T047 after T044–T046; T048 after T047; T049 after T043 and T048. T051 → T052, T053 → T054. T055 needs T029 and T042. T039 covers the writer pages too.
- Amendment 5: T069, T070, T074 together; T071 and T072 after T070; T073 after T069; T075 after T073 and T074; T076 after T075; T077 after T071, T072 and T075; T078 after T077. T079 any time once the owner has written it. T080 and T081 any time; T082 after T081; T083 after T080 and T082.

## Parallel examples

- Phase 2: T005, T006, T007 together; then T008 and T009.
- US1: T010 with T011 and T012; T014 after them.
- US2: T016, T018, T022, T023, T024 together; then T017, T019, T020, T025, T026.
- US3: T030 and T031 together once the mock is approved.
- US5: T044, T045, T046, T050 together; T052 and T053 together after T051.

## Implementation strategy

1. **MVP:** Phases 1–3 with the test library: a public build anyone can read, safely. Shown on a PR
   preview.
2. **The real library:** Phase 4, ending in the first full fill and upload (T029).
3. **Credit and About:** Phase 5, so the site is ready to share.
4. **Writer pages:** Phase 8, so the site opens with writers as a way in. The reviewed list (T041, T042) can start now, alongside anything else.
5. **Yearly batch and polish:** Phases 6 and 7; the cost check (T036) before announcing the address.
