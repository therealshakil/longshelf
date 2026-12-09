# Tasks: The Library is home

Spec: `spec.md`. Preview: `design-mocks/library-home.html`.
The plan is small enough to live here: one route moves, a few components change, nothing touches the data layer.

## Plan

- `routes/+page.svelte` and `+page.ts` become the Library (moved from `routes/library/`). `routes/library/+page.ts` redirects to `/` with its query.
- New: `ReadingRows.svelte` (bar-only rows), `ShelfRail.svelte` (generalises `LetterRail` to any groups), `BookList.svelte` (the list view), `BackToTop.svelte`, `lib/library/shelf.ts` (grouping and filing names, unit-tested), `lib/library/prefs.ts` (per-device choices in localStorage).
- Changed: `LibraryTabs` (order, hidden empty tabs, public order), `AuthorList` (portraits, list), `AppHeader` (no Home), `SyncStatus` (icon and tooltip, 7-day rule), `BookTile` status weight, `ReadNextShelf` (Read next folded, without reasons).
- Removed: `CurrentBook`, `LedgerRow`, `WritersRow` and their design-catalogue pages; `LetterRail` once `ShelfRail` replaces it.

## Tasks

- [X] T001 Shelf helpers: group by recent (This week, then months), title letter, author surname letter; filing name rule. Unit tests.
- [X] T002 Per-device prefs: shelf order, view, Read next open.
- [X] T003 Move the Library to `/`; redirect `/library`; update every link to `/library`.
- [X] T004 ReadingRows (owner Reading, public Continuing), three then "N more".
- [X] T005 Tabs: new order, Books replaces Recently added and All Books, empty tabs hidden, public order with Collections first.
- [X] T006 Books tab: order and view switches, grid and list, groups, ShelfRail, BackToTop.
- [X] T007 Read next disclosure in Books (owner, AI on), plain variant.
- [X] T008 Writers tab: portraits or initials, grouped by surname, ShelfRail.
- [X] T009 Header: no Home, "Search"; SyncStatus icon, tooltip, 7-day rule, on both libraries.
- [X] T010 Quieter statuses and group headings.
- [ ] T011 Public front page: line, count, About link, Continuing. Built; still to view on a seeded public build before the public deploy.
- [X] T012 Remove CurrentBook, LedgerRow, WritersRow, LetterRail and their catalogue pages.
- [X] T013 e2e (57 pass, 2026-12-05): replace `home.spec.ts`, update `library.spec.ts` and any test that opens `/library` or the old tabs; axe at 390 and 1440 in both themes.
- [X] T014 Docs: DR-0016, DR-0002 and DR-0003 notes, DESIGN.md (the Book Leads Rule), surface briefs, PLAN.md index, JOURNAL.

## Amendment 1 (locked 2026-12-08)

- [X] T015 `ContinueShelf.svelte` for the public library: covers, a thin progress line, titles in two lines, sideways scroll, one link per book, the away state; "Continue reading" and "Kept on this device." (FR-012, FR-013).
- [X] T016 The public front page uses it; the owner's library keeps ReadingRows (FR-014). e2e and axe for the public front page with books started.
- [X] T017 Deploy the public library; check it live at 390 and 1280, light and dark.

