# Implementation Plan: Rich search autocomplete

**Branch**: `012-search-autocomplete` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Approved Mock**: `design-mocks/search-autocomplete.html` (approved and locked 2026-12-09)

## Summary

Upgrade the header search field in `AppHeader.svelte` into an accessible, client-only rich autocomplete combobox (`SearchCombobox.svelte`) powered by the existing MiniSearch browser index and local `LibrarySource` data.
On viewports wider than 40 rem it opens a wide Raised Paper popover anchored to the right edge of the search pill; on viewports at or below 40 rem it promotes the same search control into a full-screen search sheet so mobile keyboards never drop focus or crush the results.
Zero new dependencies, zero Worker CPU, and full offline parity.

## Technical Context

- **Language / Framework**: TypeScript, Svelte 5 runes, SvelteKit 3, Tailwind v4 + Longshelf `--r-` tokens.
- **Search engine**: Existing `minisearch` 7.2.0 (`apps/web/src/lib/search/book-search.ts`, DR-0008).
- **Data sources**: `library.allBooks()`, `library.authors()` (already joined with `/api/details` portraits, life dates, and `firstYear` in `createSnapshotLibrary`), `library.status(bookId)`, `onDevice()`, `connection()`, `languageName()`.
- **Visual primitives**: Existing `Cover.svelte` (2:3 cover and blind-tooled leather initial at `<= 5.5rem`, plus offline `away` state), Lucide icons (`Search`, `X`, `Check`, `CloudOff`, `ArrowRight`).
- **Testing**: Vitest unit tests (`suggest.test.ts`, `token-only.test.ts`, `catalogue-complete.test.ts`), Playwright e2e + `@axe-core/playwright` (`search-autocomplete.spec.ts` plus existing `search.spec.ts`, `offline-mode.spec.ts`, `a11y.spec.ts`).

## Key Architecture Decisions

1. **Reuse `createBookSearch` for books + small MiniSearch index for writers (`apps/web/src/lib/search/suggest.ts`).**
   Autocomplete and `/search?q=…` share the exact same accent-folding (`plain()`), prefix (`>= 2`), fuzzy (`>= 4`), and ranking rules for books, so counts and top matches never contradict each other.
   Tag-only matches are detected directly from `bookSearch`'s `reason === 'Tag matches'`.
2. **Lazy catalogue load on first focus/input.**
   `SearchCombobox` loads `library.allBooks()` and `library.authors()` on first focus or input (never on page mount) and reads `library.status(id)` only for the at most 5 displayed books.
   Sample and local Calibre modes remain fetch-free (`no-details-fetch.test.ts` stays green), and initial page paint is untouched.
3. **Single `<input type="search" role="combobox">` promoted via CSS on phones.**
   Rather than mounting a second input inside a separate modal, one input stays mounted inside `.search-shell` (preserving its `2.75rem` layout slot) while its inner `.search-box` becomes `position: fixed; inset: 0` when the phone sheet is open.
   This keeps mobile virtual keyboard focus unbroken (especially on iOS Safari), avoids duplicate ARIA IDs, and ensures zero layout jump in the header.
4. **Catalogue and token-only compliance.**
   Adding `SearchCombobox.svelte` under `apps/web/src/lib/components/` requires a matching `/design/search-combobox` entry (`catalogue-complete.test.ts`) and strict token-only CSS (`token-only.test.ts`: no raw colours, no px other than `1px`, no transitions/animations).

## File Changes

- `apps/web/src/lib/search/book-search.ts`: export `plain()` helper so `suggest.ts` shares identical accent-folding.
- `apps/web/src/lib/search/suggest.ts` (new): writer + book suggestion index, ranking, caps (3 writers, 5 books), and memoized `librarySuggest()`.
- `apps/web/src/lib/search/suggest.test.ts` (new): unit tests for threshold, writers + books ranking, accents/typos, tag-only detection, caps, and counts.
- `apps/web/src/lib/components/SearchCombobox.svelte` (new): desktop wide popover + phone full-screen sheet, full ARIA combobox keyboard handling, Clear button, offline line & away marking, reading status, and polite live announcements.
- `apps/web/src/lib/components/AppHeader.svelte`: replace static `<form class="search">` with `<SearchCombobox {query} />`.
- `apps/web/src/routes/design/search-combobox/meta.ts` & `+page.svelte` (new): catalogue entry showing desktop matches, offline + progress, tag-only match, and empty state.
- `apps/web/tests/e2e/search-autocomplete.spec.ts` (new): desktop, phone sheet, keyboard, offline, and axe WCAG 2.2 AA (light/dark, 390/1280).
- `apps/web/tests/e2e/search.spec.ts`, `offline-mode.spec.ts`, `a11y.spec.ts`: update `getByRole('searchbox')` to `getByRole('combobox')` to match the upgraded accessible combobox role.

## Constitution Check

1. **Serves**: I (calm, zero motion, quiet under 2 chars, offline clarity), V (adopts existing MiniSearch + Cover + LibrarySource rather than building a second search or cover layer), IX (zero new dependencies, zero Worker CPU).
2. **Violates**: none.
3. **Subtracts**: one single combobox DOM tree across desktop and phone instead of duplicated modal inputs; reuses `Cover.svelte` directly for miniature covers and leather bindings.
4. **Calm**: faithful to the approved `design-mocks/search-autocomplete.html` and `apps/web/DESIGN.md`.
