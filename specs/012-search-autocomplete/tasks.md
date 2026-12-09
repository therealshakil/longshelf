# Tasks: Rich search autocomplete (Spec 012)

**Input**: `specs/012-search-autocomplete/spec.md`, `plan.md`, `research.md`, `design-mocks/search-autocomplete.html`

## Phase 1: Suggestion engine (US1, US3)

- [x] T001 Export `plain` from `apps/web/src/lib/search/book-search.ts` so writer and book search share identical accent-folding.
- [x] T002 Create `apps/web/src/lib/search/suggest.ts` implementing `createSuggest` and `librarySuggest` (min 2 chars, up to 3 writers, up to 5 books, tag-only detection, total matching book count).
- [x] T003 Create `apps/web/src/lib/search/suggest.test.ts` covering threshold, writers + books matching, accents and typos, exact-match ordering, caps, tag-only flag, and empty queries.

## Phase 2: Autocomplete UI & header wiring (US1, US2, US3, US4)

- [x] T004 Create `apps/web/src/lib/components/SearchCombobox.svelte` implementing the approved desktop wide popover and phone full-screen sheet, Writers + Books rows, `Cover.svelte` reuse, reading progress, offline line and away state, Clear button, keyboard combobox navigation, Escape/click-outside/afterNavigate closing, and polite live status announcements, adhering strictly to `token-only.test.ts`.
- [x] T005 Wire `SearchCombobox` into `apps/web/src/lib/components/AppHeader.svelte` replacing the static search form.

## Phase 3: Design catalogue & e2e / accessibility verification

- [x] T006 Add `apps/web/src/routes/design/search-combobox/meta.ts` and `+page.svelte` (covering Matches, Offline + progress, Tag match, and No matches) to satisfy `catalogue-complete.test.ts`.
- [x] T007 Update `getByRole('searchbox')` to `getByRole('combobox')` in `apps/web/tests/e2e/search.spec.ts`, `offline-mode.spec.ts`, and `a11y.spec.ts`.
- [x] T008 Add `apps/web/tests/e2e/search-autocomplete.spec.ts` covering desktop popover, direct writer/book navigation, keyboard traversal, Clear/Escape, tag-only match, no-match empty state, phone full-screen sheet (390 px), offline marking, and axe WCAG 2.2 AA in light and dark at 390 px and 1280 px.
- [x] T009 Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, and Playwright e2e tests; capture live app screenshots at 1280 px and 390 px in light and dark and inspect visually.
- [x] T010 Update `docs/JOURNAL.md` and commit cleanly on `012-search-autocomplete`.
