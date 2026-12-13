---
description: "Task list for spec 013, page-based reader progress"
---

# Tasks: Page-based reader progress

**Input**: design documents in `specs/013-reader-progress/` (spec locked 2026-12-12; plan, research,
data model, `contracts/reader-progress.md`, quickstart).

**Tests**: included; the quickstart names them.

**Where**: paths are under `apps/web/`, branch `013-reader-progress`. Approved mock:
`design-mocks/reader-progress.html`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Foundational (the counting module)

- [X] T001 [P] Unit tests first in `src/lib/reader/place-numbers.test.ts`: label cleaning, the trust rule (R8), totals, the five states in the data model, every row of the Go to table, the NCX reader (R7).
- [X] T002 `src/lib/reader/place-numbers.ts` to pass T001, and the engine types it needs in `src/lib/reader/foliate.d.ts`.
- [X] T003 `src/lib/reader/Reader.svelte`: open the book first and hand over a usable print list; after each turn report the place and turns left; expose going to a number and the chapters' numbers.

**Checkpoint**: the reader knows its page or location; nothing looks different yet.

## Phase 2: US1, see where I am (P1) 🎯 MVP

- [X] T004 [US1] `ReaderChrome.svelte`: one line, the 2px bar, turns left, chapter name on phones, ink for the pressed bookmark; no percentage, minutes, other device or Story so far.
- [X] T005 [P] [US1] `KoboNotice.svelte`: chapter only, no percentage (FR-001).
- [X] T006 [US1] `routes/read/[id]/+page.svelte`: wire it, drop the wiring that only served the Story so far button, and make Escape show and hide the bars (R11).
- [X] T007 [US1] E2E in `tests/e2e/reader-progress.spec.ts`: the line at 320, 360 and 1280px, the same place at two widths and sizes, turns left, Scroll, Escape, what's gone.

## Phase 3: US5, print pages (P2)

- [X] T008 [US5] A tiny EPUB made by the tests (`tests/e2e/print-book.ts`): an NCX print list, roman front matter, a skipped page, text after the last page; and a broken-list variant.
- [X] T009 [US5] E2E: Page N of T, roman, before the first page, after the last, and the fallback to locations.

## Phase 4: US2, go to (P2)

- [X] T010 [US2] `GoToPlace.svelte` and its wiring: the box, Back to, focus, Escape, a tap on the page.
- [X] T011 [US2] E2E for both kinds, by touch and by keyboard.

## Phase 5: US3, Contents (P2)

- [X] T012 [US3] `ContentsPanel.svelte`: numbers, total, the note, ink for the current row.
- [X] T013 [US3] E2E: the numbers show, and a chosen chapter lands within one (SC-004).

## Phase 6: US4, the number while reading (P3)

- [X] T014 [US4] `settings.ts`, `TextPanel.svelte` and the route: the switch and the margin number, with a settings unit test.
- [X] T015 [US4] E2E: off by default, on with the bars hidden, the text doesn't move.

## Phase 7: Finish

- [X] T016 [P] Design catalogue: reader-chrome, contents-panel and kobo-notice updated; a go-to-place page.
- [X] T017 [P] `DESIGN.md`: the oxblood and other-device rules, for the reader (FR-009).
- [X] T018 Axe on the box, Contents and the bars in three themes (SC-005); lint, typecheck, unit tests, everyday e2e.
- [X] T019 Run the module's rule over both Calibre libraries (SC-006), and check three real print-numbered books against their lists (SC-007). Time Contents in the book with the most chapters (R9).
- [X] T020 Look at the built screens beside the mock; journal and plan; open the PR.
- [X] T021 The owner's look on a phone, then merge and deploy from main. Merged (#9) and deployed 2026-12-13; looked at on a phone the same day.
