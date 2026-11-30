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

- [ ] T001 Check what Cloudflare gives for free and record it in `specs/008-public-showcase/research.md` under R2 and R11: (a) the owner opens the dashboard's Notifications page and says whether a Workers usage notification exists for the Free plan, and turns it on if so; (b) on a preview, confirm whether requests for static assets count towards the Workers daily request total (Workers analytics before and after loading a page 20 times); (c) whether the GraphQL Analytics API returns `workersInvocationsAdaptive` for a Free account with a read-only token; (d) whether Email Routing's send-email binding works on the Free plan to the owner's verified address. Each answer with its source or the observed numbers.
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
- [ ] T029 [US2] With the owner: create `~/Calibre Showcase`, set the `showcase` target, fill all 451 books, upload to `diaspora.longshelf.org`; record counts and time in `docs/JOURNAL.md` (SC-004a). Then upload the private library once so it gets its identity row.

**Checkpoint**: the showcase library exists and is online; crossed uploads are refused both ways.

---

## Phase 5: User Story 3 - A visitor learns what the collection is (P2)

**Goal**: an About page and a source line on every book (FR-012, FR-013).

**Independent Test**: from any page, reach About in one step; a DocSouth book page shows the UNC CC BY credit (SC-005, SC-006).

- [ ] T030 [P] [US3] `apps/web/src/routes/about/+page.svelte` per the approved mock: collection, the US public-domain rule (DR-0011), sources, takedown contact from `TAKEDOWN_CONTACT`, name and line from `LIBRARY_NAME` and `LIBRARY_TAGLINE`. Public mode only; 404 on the private library.
- [ ] T031 [P] [US3] Source and licence line on `apps/web/src/routes/book/[id]/+page.svelte` from `Book.source` via `packages/shared/src/library/sources.ts`, per the mock; nothing when `source` is unset (the private library).
- [ ] T032 [US3] An About link reachable in one step from every public page (header or footer per the mock).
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
- [ ] T037 Alerts (R11): if T001 found a dashboard notification, record that it's on. Otherwise build `apps/web/usage-watch.ts` with `apps/web/wrangler.usage-watch.jsonc` (hourly cron; GraphQL Analytics with a read-only token as a secret; one email a day past 60,000 requests and again past 85,000, through the Email Routing send binding) and add it to `deploy:showcase`. Unit test the thresholds.
- [ ] T038 [P] `docs/DESIGN.md` and `apps/web/DESIGN.md`: the public mode, the gate's open list, the showcase deployment, targets and identity, recorded from the shipped build.
- [ ] T039 Impeccable finish review of the public pages against the approved mock; fix what it finds.
- [ ] T040 The owner's checks: read a book on a phone at `diaspora.longshelf.org` with no sign-in; the live probes in quickstart §4 on both libraries; `docs/PLAN.md` row and `docs/JOURNAL.md` updated.

---

## Dependencies

- Phase 1 → Phase 2 → stories. T002 (mock) blocks T013, T030, T031, T032 only; everything else can start once Phase 2 is in.
- US1 (Phase 3) and US2 (Phase 4) are independent after Phase 2; both are needed for a live site (T029 uploads into what US1 serves).
- US3 needs T002 and T006. US4 needs T029's library to exclude from.
- Phase 7 after US1–US3. T036 needs T001; T037 needs T001.

## Parallel examples

- Phase 2: T005, T006, T007 together; then T008 and T009.
- US1: T010 with T011 and T012; T014 after them.
- US2: T016, T018, T022, T023, T024 together; then T017, T019, T020, T025, T026.
- US3: T030 and T031 together once the mock is approved.

## Implementation strategy

1. **MVP:** Phases 1–3 with the test library: a public build anyone can read, safely. Shown on a PR
   preview.
2. **The real library:** Phase 4, ending in the first full fill and upload (T029).
3. **Credit and About:** Phase 5, so the site is ready to share.
4. **Yearly batch and polish:** Phases 6 and 7; the cost check (T036) before announcing the address.
