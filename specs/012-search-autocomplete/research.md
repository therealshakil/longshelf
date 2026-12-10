# Research Notes: Rich search autocomplete (Spec 012)

**Date**: 2026-12-09

## R1. Accessible combobox role vs existing searchbox tests

- Under WAI-ARIA 1.2 APG (Editable Combobox with List Popup, https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/), an `<input type="search" role="combobox">` exposes role `combobox` to assistive technologies, paired with `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, and `aria-activedescendant`.
- Keeping `<form role="search">` preserves the Search landmark, and keeping `type="search"` preserves mobile Search keyboard actions.
- Existing tests in `apps/web/tests/e2e/search.spec.ts`, `offline-mode.spec.ts`, and `a11y.spec.ts` used `getByRole('searchbox')`; they update cleanly to `getByRole('combobox')`.

## R2. Writer metadata availability and performance

- Checked `packages/shared/src/library/snapshot.ts` (`createSnapshotLibrary`) and `apps/web/src/lib/library/mirror.ts` (`fetchMirror`):
  - `library.authors()` already merges `lifeDates` and `portrait` from `/api/details` when present and returns `{ author, bookCount }[]`.
  - `library.allBooks()` already merges `firstYear` from Calibre's `first_published` column or `/api/details`.
  - `library.status(bookId)` reads cached mirror places (60 s TTL) + synchronous `localStorage` places, so checking status for up to 5 visible books takes < 1 ms and never triggers a network request while typing.
- `apps/web/src/lib/library/no-details-fetch.test.ts` ensures sample and local-Calibre modes never call `fetch`. Loading `library.allBooks()` and `library.authors()` lazily on focus/input preserves that invariant completely.

## R3. Single-input CSS sheet promotion on phones

- On iOS Safari, calling `.focus()` asynchronously on a newly mounted `<input>` inside a modal after tapping a trigger can fail to raise or keep the virtual keyboard.
- Keeping one `<input>` mounted inside `.search-shell` and switching its wrapper to `position: fixed; inset: 0` when `sheetOpen` is active on `<= 40rem` keeps focus continuous on the same native element with zero reflow of the header underneath.

## R4. Existing invariants verified before coding

- `apps/web/tests/unit/token-only.test.ts`: scans all `.svelte` files under `src/lib/components`, `src/lib/catalogue`, and `src/routes`. Bans raw hex/color functions, raw `px` other than `1px`, Tailwind default palette classes, and any `transition`/`animation`/`duration-*`.
- `apps/web/tests/unit/catalogue-complete.test.ts`: requires a `/design/<kebab-name>` page (`meta.ts` + `+page.svelte`) for every `.svelte` file in `src/lib/components/`, with all 7 calm-ds checks and valid published sources (keeping ASSUMPTION-only decisions under 20%).
