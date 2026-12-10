---
description: "Task list for spec 010, reader text settings"
---

# Tasks: Reader text settings

**Input**: design documents in `specs/010-reader-settings/` (spec locked 2026-12-01; plan, research,
data model, `contracts/text-sheet.md`, quickstart).

**Tests**: included. The quickstart names unit tests (settings, `bookCss`) and e2e (sheet, settings
reaching the book, offline font, axe), and the project ships each feature with them.

**Where**: all paths are under `apps/web/` in the worktree
`/home/shakil/Projects/ribbon/.claude/worktrees/reader-improvements`, branch
`worktree-reader-improvements`. Approved mock: `design-mocks/reader-settings.html`.

**Out of scope** (spec): presets, reading ruler, brightness, page-turn animation, tap zones, and the
foliate-js move to Readest's fork. That fork experiment is set aside in a named `git stash` in this
worktree, untouched, for the owner to decide separately.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1, US2 or US3 from the spec

---

## Phase 1: Setup (fonts and their files)

**Purpose**: the font files every later phase needs. One-off, outside the project's dependencies.

- [ ] T001 Download the four new fonts from upstream (research R2): Source Serif 4 (adobe-fonts/source-serif, variable roman and italic), EB Garamond (google/fonts `ofl/ebgaramond`, variable roman and italic), Gentium Book Plus (google/fonts `ofl/gentiumbookplus`, regular, italic, bold, bold italic), OpenDyslexic (antijingoist/opendyslexic, regular, italic, bold, bold italic). Check each licence against the repo's own OFL file. Compress any TTF/OTF to woff2 with fontTools in a throwaway venv in the scratchpad (never a project dependency, FR-025). Put the woff2 files and each `OFL-<Family>.txt` in `static/reading-fonts/` (FR-019).
- [ ] T002 Make the six two-glyph previews (research R3): `pyftsubset <font> --text=Aa --flavor=woff2` for Literata, Source Serif 4, EB Garamond, Gentium Book Plus, Atkinson Hyperlegible Next and OpenDyslexic, into `static/fonts/preview/` (about 1–3 KB each, about 15 KB in all).
- [ ] T003 Write `static/reading-fonts/README.md`: each font's upstream URL and version or commit, its licence, the exact fontTools commands used in T001 and T002, and the rule that a changed file gets a new file name (data model, Caches).

---

## Phase 2: Foundational (settings, font table, stylesheet, service worker)

**Purpose**: the model and plumbing all three stories use.

**⚠️ No story work until this phase is done.**

- [ ] T004 [P] Unit tests first in `src/lib/reader/settings.test.ts`: the new fields and defaults from `data-model.md` (`size` 20 px; `font` one of `literata`, `source`, `garamond`, `gentium`, `atkinson`, `dyslexic`, default `literata`; `weight` `regular`|`medium`|`bold`, default `regular`; `letters` `normal`|`wider`|`widest`, default `normal`; `justify` and `ownFonts` booleans, default `false`); a saved `size` of 0–6 maps across from the old table 15, 16, 18, 20, 22, 24, 28 (research R4); a saved size outside 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 32 and not 0–6 falls back to 20; unknown values fall back to defaults; a saved `page` is kept (SC-007).
- [ ] T005 [P] Unit tests first in a new `src/lib/reader/reader-styles.test.ts`, one per row of the contract's book-stylesheet table: size in rem (px / 16); the chosen family on `html`, then Literata, then generic, forced on body and headings only when `ownFonts` is false; weight 400/500/650; letters 0/0.04em/0.08em with word-spacing 0/0.12em/0.24em; Justify off gives `text-align: start; hyphens: manual`, on gives `text-align: justify; hyphens: auto` on body paragraphs only, not headings, epigraphs or poems; only the chosen font's `@font-face` rules appear (FR-020); chapter-opening rules unchanged.
- [ ] T006 Extend `src/lib/reader/settings.ts` to pass T004: the fields, `DEFAULTS`, the pixel size steps and old-index mapping, and `parseSettings` that never throws (FR-022). Keep the storage key `longshelf.reader.v1`.
- [ ] T007 [P] Create `src/lib/reader/fonts.ts`, the reading-font table from `data-model.md`: `id`, `name` (tile label), `family`, `files` (weight range, style, path under `/fonts/` for Literata and Atkinson or `/reading-fonts/` for the rest), `preview` (`/fonts/preview/...`), `licence`.
- [ ] T008 Update `src/lib/reader/reader-styles.ts` (`bookCss`) to pass T005, reading font data from `fonts.ts` (depends on T006, T007).
- [ ] T009 [P] In `src/service-worker.ts`: leave `/reading-fonts/` out of `SHELL_FILES` (as `/sample/` is), keep `/fonts/preview/` in the shell, and add a cache-first route for `/reading-fonts/*` into a new, unversioned `fonts-v1` cache that stores each file the first time it's fetched, following the `covers-v1` pattern (research R1, FR-020).

**Checkpoint**: settings parse, the stylesheet honours every setting, and fonts load only when asked.

---

## Phase 3: User Story 1 - Change text on a phone while seeing the page (P1) 🎯 MVP

**Goal**: the Text panel becomes a bottom sheet on phones and stays a right-hand sheet from 40rem,
with the first view of size, font, theme and page.

**Independent test**: at 360px, open Text in a book, change size, font, theme and page mode; the
page stays visible and undimmed, and every option row stays on one line.

- [ ] T010 [P] [US1] e2e first in `tests/e2e/reader.spec.ts`: at 360px the dialog "Text" is anchored to the bottom, no backdrop dims the page, and at least a third of the page shows above it (SC-002); at 1280px it opens from the right; every option row's width is within the sheet's at 320, 360 and 640px, with no wrap (SC-001); Larger text grows the book text at once and the status reads the new "N px"; Smaller text is disabled at 14 and Larger at 32; Escape, the close button and a tap on the page close it and focus returns to the Aa button (FR-007); resizing across 40rem with the sheet open keeps it open on the other side.
- [ ] T011 [P] [US1] Add a transparent-overlay prop to `src/lib/components/ui/sheet/sheet-content.svelte` so the page stays undimmed (research R9, FR-003).
- [ ] T012 [P] [US1] Rework `src/lib/components/Segmented.svelte` as one equal-width row that never wraps, keeping its pill look and native radio group (research R10, FR-005); update `src/routes/design/segmented/` to match.
- [ ] T013 [P] [US1] Create `src/lib/components/ChoiceTiles.svelte`: a native radio group of tiles, three across, visually hidden inputs, the 3px focus ring, each tile with a visual (an "Aa" in a given font family, or a swatch) and a label, with an optional accessible name per option (Theme's "Match system") (research R10, FR-009, FR-010).
- [ ] T014 [US1] Rebuild `src/lib/components/TextPanel.svelte` as the sheet: side from `MediaQuery('(max-width: 40rem)')`, `bottom` below and `right` from 40rem; phone height capped at 62svh; first view in contract order: Smaller text, the size `<output>` in a polite status, Larger text; Font as `ChoiceTiles` with the six tiles, each "Aa" drawn from its preview file via `@font-face` on `/fonts/preview/` (FR-021); Theme as `ChoiceTiles` System/Paper/Night with swatches; Page as `Segmented` Turn pages then Scroll; every change written to settings at once (FR-006); reduced motion respected (FR-024). Depends on T006, T011–T013.
- [ ] T015 [US1] In `src/lib/reader/Reader.svelte`, re-apply the book stylesheet when any of the new settings change, so the page updates while the sheet is open (FR-006).

**Checkpoint**: the reported phone breakage is fixed; this is shippable on its own.

---

## Phase 4: User Story 2 - Choose a font that suits the reader (P1)

**Goal**: six fonts, each downloaded only when chosen and kept for offline.

**Independent test**: pick each font in turn and see the page use it; go offline and a font picked
earlier still shows.

- [ ] T016 [P] [US2] e2e first in `tests/e2e/reader.spec.ts`: the Font radiogroup holds Literata, Source Serif, Garamond, Gentium, Atkinson and OpenDyslexic; opening a book with default settings requests no `/reading-fonts/` file (SC-004); opening the sheet requests only `/fonts/preview/` files; picking Garamond requests only Garamond's files and the book's computed font-family starts with it; after picking it, going offline and reloading, the book still shows Garamond (SC-005); offline, picking Gentium never fetched shows "Gentium comes back when you're online." and the page stays in Literata.
- [ ] T017 [US2] In `TextPanel.svelte`, when the sheet opens offline (`navigator.onLine === false`) and the chosen font's file isn't in `fonts-v1` (one `caches.match`), show the one quiet line "<Name> comes back when you're online." under Font; the choice is kept (research R11, spec edge case).
- [ ] T018 [US2] In `Reader.svelte`, set `lang` on a section document that has none, from the book's language, so Justify's hyphenation (US3) and the fonts' language features use the right rules (plan, Reader.svelte).

**Checkpoint**: fonts work online and offline, with nothing downloaded until chosen.

---

## Phase 5: User Story 3 - Fine-tune under More (P2)

**Goal**: line spacing, margins, weight, letter spacing, Justify, Book's own fonts and Back to the
defaults, one tap away.

**Independent test**: open More, change each setting and check the page, then Back to the defaults
returns every setting to its default.

- [ ] T019 [P] [US3] e2e first in `tests/e2e/reader.spec.ts`: More settings is a closed disclosure when the sheet opens (FR-012); it holds Line spacing, Margins, Weight, Letter spacing (radiogroups) and Justify, Book's own fonts (switches) in contract order; Bold sets the book body to 650; Widest sets letter-spacing 0.08em and word-spacing 0.24em; Justify on gives `text-align: justify` and `hyphens: auto` on paragraphs, off gives ragged right with no hyphens (FR-002); Book's own fonts on removes the forced family and the font tiles show the book's fonts are in use; Back to the defaults returns every setting to `DEFAULTS` with no confirmation (FR-018); on a phone the sheet grows while More is open; the largest size with Wide margins at 320px causes no sideways scroll.
- [ ] T020 [US3] In `TextPanel.svelte`, add More settings as a native `<details>`/`<summary>` (closed on open): Line spacing and Margins as `Segmented` with today's options and defaults (FR-013), Weight Regular/Medium/Bold (FR-014), Letter spacing Normal/Wider/Widest (FR-015), Justify and Book's own fonts as `<button role="switch" aria-checked>` (FR-016, FR-017), and Back to the defaults writing `DEFAULTS` (FR-018). On phones the sheet grows to 88svh while More is open, scrolling inside (research R9).
- [ ] T021 [US3] With Book's own fonts on, mark the font tiles as not in use (the book's fonts are), with words, not only colour (FR-017).

**Checkpoint**: all three stories work on their own.

---

## Phase 6: Polish and cross-cutting

- [ ] T022 [P] Accessibility in `tests/e2e/a11y.spec.ts` (or the reader spec's axe block): zero axe violations in the open sheet, first view and More, in Paper, dark and Night, at 360 and 1280px (SC-006, FR-023); Night with Bold keeps text contrast in the calm band (spec edge case).
- [ ] T023 [P] Spec 002 pointers: confirm spec 002 FR-004 and FR-009 point to this spec (done 2026-12-01) and the design catalogue pages for `Segmented` and `ChoiceTiles` exist with rationale and sources (`src/routes/design/`), as the catalogue tests require.
- [ ] T024 Finish review with the impeccable skill against `design-mocks/reader-settings.html` at 360 and 1280px in all three themes; fix what it finds.
- [ ] T025 Run the quickstart by hand on a phone-width browser (`specs/010-reader-settings/quickstart.md`, steps 1–9); record the result in `docs/JOURNAL.md`.
- [ ] T026 Docs: `docs/PLAN.md` row for 010, `apps/web/DESIGN.md` for the sheet and tiles (via impeccable document), and a `docs/JOURNAL.md` entry. Then merge `worktree-reader-improvements` into main (pulling main in first), and deploy only from main, with the owner's OK.

---

## Dependencies and execution order

- **Setup (T001–T003)** first: T002 needs T001's files; T003 records both.
- **Foundational (T004–T009)** after Setup, and blocks every story. T006 needs T004; T008 needs T005–T007; T009 is independent.
- **US1 (T010–T015)** after Foundational. T014 needs T011–T013; T015 needs T006.
- **US2 (T016–T018)** after US1's T014 (it adds to the sheet).
- **US3 (T019–T021)** after US1's T014; independent of US2.
- **Polish (T022–T026)** after the stories wanted. T026 last.

### Parallel opportunities

- Foundational: T004, T005, T007 and T009 at once.
- US1: T010, T011, T012 and T013 at once, then T014.
- After US1: US2 and US3 can go side by side (they touch different parts of `TextPanel.svelte`, so do them one after the other if one person).
- Polish: T022 and T023 at once.

### Parallel example: User Story 1

```text
Task: "e2e for the sheet at 360 and 1280px in tests/e2e/reader.spec.ts" (T010)
Task: "transparent-overlay prop in src/lib/components/ui/sheet/sheet-content.svelte" (T011)
Task: "one-row Segmented in src/lib/components/Segmented.svelte" (T012)
Task: "ChoiceTiles in src/lib/components/ChoiceTiles.svelte" (T013)
```

## Implementation strategy

1. **MVP**: Setup, Foundational, then US1. Stop and check at 360px: the reported breakage is fixed.
2. **Then US2**: the six fonts with offline keeping.
3. **Then US3**: More settings.
4. **Polish**: axe, finish review, hand check, docs, merge, deploy from main.

Each step leaves the reader working: settings default to today's look (SC-007).
