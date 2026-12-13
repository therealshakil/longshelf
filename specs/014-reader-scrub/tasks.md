---
description: "Task list for spec 014, drag the progress bar"
---

# Tasks: Drag the progress bar

**Input**: `specs/014-reader-scrub/` (spec locked 2026-12-12; plan, research). Paths are under `apps/web/`,
branch `014-reader-scrub`. Approved mock: `design-mocks/reader-scrub.html`.

## Phase 1: Foundational

- [X] T001 Unit tests, then spots, the nearest spot and the words in `src/lib/reader/place-numbers.ts` (D1, D4).
- [X] T002 `src/lib/reader/Reader.svelte`: hand over spots, chapters and words; open a spot; say if the reader is still at the landing (D5, D6).

## Phase 2: US1, drag (P1) 🎯 MVP

- [X] T003 [US1] `src/lib/components/ProgressBar.svelte`: dot, drag, tap, label, cancel (D7).
- [X] T004 [US1] Host it in `ReaderChrome.svelte`; wire the route: Escape, and room under the text (FR-004, FR-009).
- [X] T005 [US1] E2E in `tests/e2e/reader-scrub.spec.ts`: drag, tap, cancel both ways, nothing saved, print pages, Scroll, widths.

## Phase 3: US2, Back (P1)

- [X] T006 [US2] Runs of moves in `routes/read/[id]/+page.svelte`, for drags and Go to (FR-010), with E2E.

## Phase 4: US3, words (P2)

- [X] T007 [US3] Words after a pause, with E2E that they're on the screen that opens (SC-005).

## Phase 5: US4, without dragging (P2)

- [X] T008 [US4] Native slider, keys and the Open button (D2, D3), with E2E.

## Phase 6: Finish

- [X] T009 Catalogue page, `DESIGN.md`, axe in three themes at rest and mid-drag, and a design check against the mock.
- [X] T010 Real books (SC-001), full e2e, lint, typecheck, unit tests; PR.
- [X] T011 Owner: try it on a phone (SC-004, screen reader, edge swipes), then merge with spec 013 in one PR (#9, owner 2026-12-13) and deploy from main. Merged and deployed 2026-12-13; the owner checked it on a phone the same day: hard to hit (T012).
- [X] T012 The bar for thumbs (FR-016), with E2E at 320, 360 and 412px.
- [X] T013 Merged (#10) and deployed 2026-12-13. The owner tried it on a phone the same day: no back swipe.
