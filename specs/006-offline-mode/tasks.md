---
description: "Tasks for spec 006, offline mode"
---

# Tasks: Offline mode

**Input**: `specs/006-offline-mode/` (plan.md, spec.md, research.md R1–R7, data-model.md, contracts/ui.md, quickstart.md). Approved mock: `design-mocks/offline-mode.html` (owner, 2026-11-28).

**Tests**: included, because plan.md lists them (Vitest units, one Playwright spec, the a11y matrix).

**Rules for every task**:
- No new npm dependencies. Icons from `@lucide/svelte`. Use `#lib/...` imports.
- Colours, type, radius and shadows only through the `--r-` tokens; light, dark and Night must all hold.
- The mock is the look; the spec is the behaviour. Copy is word for word from contracts/ui.md.
- No decorative motion: the ring follows real progress with no CSS transition.
- Test fixtures are licence-free (the sample library).
- A task is done when its code, any doc it changes, and its `docs/JOURNAL.md` line land together.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 to US4 from spec.md

---

## Phase 1: Setup

- [X] T001 Mock approved by the owner, 2026-11-28: `design-mocks/offline-mode.html` (journal entry "Offline mode design pass").
- [X] T002 (Changed 2026-11-28 so the owner need not merge first: `006-offline-mode` branched from `offline-start`; one PR can carry both.) Keep spec 006 on its own branch: merge `offline-start` (startup fix, mock, spec) to `main` by PR, then branch `006-offline-mode` from `main` for the build. The owner merges.

---

## Phase 2: Foundational (blocks every story)

- [X] T003 [P] Create `apps/web/src/lib/offline/connection.svelte.ts` per contracts/ui.md: `connection()` returns `{ offline }` from a `$state`; `setOffline(boolean)`. Browser-safe on the server (offline is `false` there).
- [X] T004 Write the signal from `apps/web/src/routes/+layout.svelte`: call `setOffline(sync.state === 'offline')` in an `$effect` on the existing derived `sync` (which already combines `navigator.onLine` and the catalogue's saved-copy source), so the header and every view agree (R1, FR-012, FR-016).
- [X] T005 [P] Add `coverInitial(title: string): string` in `apps/web/src/lib/library/format.ts`: "the first letter of the title after a leading "The ", "A " or "An " (case-insensitive), upper case; the first character of the title if nothing is left". Unit tests in `apps/web/tests/unit/cover-initial.test.ts` (The Odyssey → O, A Tale of Two Cities → T, An Essay → E, To the Lighthouse → T, "The" → T, empty → "").
- [X] T006 Create `apps/web/src/lib/components/Cover.svelte` per contracts/ui.md and R4: a 2:3 box that fills its container's width; the image when `book.cover` exists, switching to the typeset binding on `onerror`; binding = title (Literata, weight 600, balanced, clamped to 5 lines), a short rule, first author (Atkinson, muted), on `--r-surface` with an inset 1px frame at 16% ink, `--r-shadow-tile`, `--r-radius-cover`; inside a wrapper with `container-type: inline-size`, below 5.5rem wide only `coverInitial` shows. Padding in percent, `cqi` only on children (R4 finding). Never the accent. `away` adds `opacity` (0.38 light, 0.32 dark and Night, as tokens) and `grayscale(1)` to the cover only.
- [X] T007 [P] Design catalogue page `apps/web/src/routes/design/cover/` (`+page.svelte`, `meta.ts`): image, binding at 16rem, 8.5rem, long title, 3.75rem; and `away` on each (the catalogue rule: every component has a design page).

**Checkpoint**: one offline signal; one cover component with its stand-in.

---

## Phase 3: User Story 1 - See what's on this device, in one place (P1) 🎯 MVP

**Goal**: a Downloaded tab, last and icon only, listing this device's downloads.

**Independent Test**: download three books, read one, open the Downloaded tab: all three, the read one first, sizes adding up to the note line; remove one on the storage page and it leaves the tab.

- [X] T008 [P] [US1] Add `downloadedItems(entries, books, positions)` in `apps/web/src/lib/offline/downloaded.ts` per data-model.md: join each entry to its catalogue book by `bookId` (title from the entry if the book left the library); `lastReadAt` = latest `readAt` among the book's positions; order "books with `lastReadAt`, newest first; then the rest by `savedAt`, newest first"; plus `{ count, totalSize }`. Unit tests in `apps/web/tests/unit/downloaded-order.test.ts`.
- [X] T009 [US1] In `apps/web/src/lib/components/LibraryTabs.svelte`, add `{ id: 'downloaded', label: 'Downloaded', icon: true }` last (R6). The icon tab renders the Lucide `circle-arrow-down` icon with `aria-label` and `title` "Downloaded". CSS: `margin-left: auto`; a 1.25rem hairline before it in `--r-border`; `position: sticky; right: 0; background: var(--r-bg)` so it stays in view in the scrolling row; min-width 4rem; muted when not selected, ink when selected; the selected underline under the icon only, not the gap. Arrow keys, Home and End already loop over `TABS`.
- [X] T010 [US1] Downloaded panel in `apps/web/src/routes/library/+page.svelte` (browser only, R2): read `list()` and listen to the `downloads` change event; build items with T008 using the page's `all` books and `library.positions`; render a grid of `BookTile` with the size line and no ✓; note line "{n} books · {size} on this device. Most recently read first." and "Manage storage" → `/settings/storage`; empty state "Nothing on this device yet." / "Tap the arrow on a book's page and it'll be here, ready to read with no connection." (FR-008 to FR-011). `?tab=downloaded` selects it.
- [X] T011 [US1] `BookTile.svelte`: a `size` prop shown as a muted tabular line, and a `hideHere` prop to drop the ✓ on the Downloaded tab.
- [X] T012 [US1] `apps/web/src/lib/components/OfflineNote.svelte`: offline, "Offline. {n} books are on this device and open now." with "See downloaded books" → `/library?tab=downloaded`; with none, today's wording (FR-017).

**Checkpoint**: the Downloaded tab works online and offline.

---

## Phase 4: User Story 2 - Know before tapping what opens offline (P2)

**Goal**: offline, books not on this device are faded and labelled in place.

**Independent Test**: download one book, go offline, open All Books and search: the downloaded one is normal ("On this device" in search), the rest faded with "Needs a connection", same order, still opening their book pages.

- [X] T013 [US2] `BookTile.svelte`: use `Cover`; `away = connection().offline && !onDevice().has(book.id)`; when `away`, `away` on the cover, title in `--r-text-muted`, and a "Needs a connection" line with the `cloud-off` icon (`aria-hidden`), inside the title link's text so it is read (FR-012, FR-014, FR-015).
- [X] T014 [P] [US2] `SearchResults.svelte`: use `Cover`; offline, a right-aligned status under the reason: "On this device" (check icon) for downloaded books, "Needs a connection" (cloud-off) for the rest; away rows get a faded cover and muted title and reason (FR-013).
- [X] T015 [P] [US2] `LedgerRow.svelte` and `CurrentBook.svelte`: use `Cover` and the same `away` marking (spec assumption: Home follows the same rule).
- [X] T016 [US2] E2E `apps/web/tests/e2e/offline-mode.spec.ts`, part 1 (quickstart steps 3, 4, 6): download Dracula; `context.setOffline(true)`; All Books lists the same titles in the same order as online; non-downloaded tiles say "Needs a connection"; search for a word matching Dracula and others; a faded result opens its book page; back online, the labels go without a reload.

**Checkpoint**: offline marking in shelves, search and Home.

---

## Phase 5: User Story 3 - A quieter Download on the book page (P3)

**Goal**: one icon control with a ring, a tick and a small menu.

**Independent Test**: tap the mark, see the ring, then the tick; open the menu, remove; the arrow returns.

- [X] T017 [US3] Rewrite `apps/web/src/lib/components/DownloadButton.svelte` per data-model.md and contracts/ui.md, keeping its storage calls and `preview` prop: a 2.75rem round button; states and accessible names exactly as the data-model table; the ring is an SVG circle, `--r-border` track and `--r-accent` arc set from progress, no transition, with a small ink stop square; tapping it aborts. The tick is a filled `--r-ink` circle with a `--r-bg` check; `update` adds a `--r-accent` dot with a 2px `--r-bg` ring. Offline and not downloaded: `cloud-off`, `aria-disabled`. Failure messages render in a slot below the action row (FR-001 to FR-005).
- [X] T018 [US3] The tick's menu in the same component, built like BookHeader's More menu (disclosure list, Escape and outside click close it, focus returns to the button): "On this device · {size}" as text; Update · {size} first when ready; Remove from this device; All downloads → `/library?tab=downloaded` (FR-004).
- [X] T019 [US3] Keep the cover on download (R5, FR-021) in `apps/web/src/lib/offline/downloads.ts`: an optional `coverUrl` on `DownloadRequest`; after a successful put, `caches.open('covers-v1').then(c => c.add(coverUrl))`, ignoring any failure. Unit test in `apps/web/tests/unit/downloads.test.ts` (cover stored; a cover failure doesn't fail the download).
- [X] T020 [US3] `apps/web/src/lib/components/BookHeader.svelte`: use `Cover` for the large cover (with `alt`); place the new control between Continue reading and More; remove "Downloads on this device" and "Remove download" from the More menu; render the control's messages under the action row.
- [X] T021 (Already there since spec 003: Details lists each file's format and size, so no change.) [US3] File format and size in Details on `apps/web/src/routes/book/[id]/+page.svelte` (FR-006): "EPUB · 1.4 MB".
- [X] T022 [US3] Update the design page `apps/web/src/routes/design/download-button/` with all 8 states from the mock, and `meta.ts`.
- [X] T023 [US3] E2E part 2 in `offline-mode.spec.ts` (quickstart step 1): download via the mark, ring then tick, menu shows the size, Remove returns the arrow; nothing removed by the first tap.

**Checkpoint**: the book page matches the mock's section 1.

---

## Phase 6: User Story 4 - A calm stand-in when there's no cover (P4)

**Goal**: no empty cover boxes anywhere.

**Independent Test**: a book with no cover shows its title and author; in search rows, its first letter.

- [X] T024 (PeriodicalRow keeps its own approved binding of publication and date, spec 002 US8; CollectionStack and the storage page use Cover.) [P] [US4] Use `Cover` in `PeriodicalRow.svelte`, `CollectionStack.svelte` and `apps/web/src/routes/settings/storage/+page.svelte`, so every cover in the app goes through it (FR-018).
- [X] T025 [US4] E2E part 3 in `offline-mode.spec.ts` (quickstart step 5): a sample book with no cover shows title and author on a tile and its initial in search; a cover whose request fails (route aborted) shows the binding with no layout shift (compare the box size before and after).

**Checkpoint**: every story works on its own.

---

## Phase 7: Polish

- [X] T026 Add the new states to the a11y matrix in `apps/web/tests/e2e/a11y.spec.ts`: the Downloaded tab (full and empty), offline All Books and search, the book page in each Download state; light, dark and Night; 390px and 1440px. Checks the Night contrast ASSUMPTION in research.md R7.
- [X] T027 [P] Add `library?tab=downloaded`, offline library and search to `pnpm design:compare` pages, beside `design-mocks/offline-mode.html`.
- [X] T028 [P] Docs: `docs/PLAN.md` spec table; `apps/web/DESIGN.md` via impeccable `document` (the Cover binding and the icon Download as components); `apps/web/.impeccable/surfaces/src-routes-library-page-svelte.md` FINISH line discharged.
- [X] T029 Impeccable finish review of the built screens against the mock (memory: impeccable for all design review). Fix material findings in one batch.
- [X] T030 Run quickstart.md: automated steps, then the owner's phone check (SC-006). Record results in `docs/JOURNAL.md`.

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → stories. T002 (branch) before any code.
- T003 → T004. T005 → T006 → T007.
- **US1** (T008–T012) needs T006 only for tiles; it doesn't need US2.
- **US2** (T013–T016) needs T003, T004, T006.
- **US3** (T017–T023) needs T006 for BookHeader; T019 is independent.
- **US4** (T024–T025) needs T006.
- Polish after the stories it covers.

```text
T001 → T002 → T003 → T004 ─┬─► US2 (T013–T016)
             T005 → T006 ──┼─► US1 (T008–T012)
                    └ T007 ├─► US3 (T017–T023)
                           └─► US4 (T024–T025) ─► T026–T030
```

## Parallel Example

```text
# After Phase 2:
T008 downloaded.ts + its test      | T014 SearchResults     | T019 downloads.ts cover
T015 LedgerRow + CurrentBook       | T024 other Cover uses  | T022 design page
```

## Implementation Strategy

1. **MVP = Phase 2 + US1**: the Downloaded tab is the owner's biggest gap. Open a PR, try it on the preview.
2. Add US2 (offline marking), then US3 (the new Download control), then US4. Each is checkable on its own.
3. Polish, the finish review, and the owner's phone check before deploy.

## Notes

- 30 tasks: Setup 2, Foundational 5, US1 5, US2 4, US3 7, US4 2, Polish 5.
- Every user story phase is independently testable per its Independent Test.
