# Implementation Plan: Page-based reader progress

**Branch**: `013-reader-progress` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/013-reader-progress/spec.md` (locked 2026-12-12)

## Summary

The reader's bottom bar becomes one line: "Page 212 of 358" where the book lists its print pages,
"Location 412 of 1,340" where it doesn't, with the turns left on the right and a 2px grey bar along the
top edge. The line opens a small Go to box. Contents shows where each chapter starts, and More settings
gains a switch for a number in the margin.

One new module, `place-numbers.ts`, does all the counting: it picks pages or locations for the book,
turns a place into a number, and a number into a place (research R5, R6, R8). The book is opened a step
earlier than today so the app can read print lists the engine skips (R7). Nothing changes in the engine,
the saved place or sync.

## Technical Context

**Language/Version**: TypeScript, SvelteKit 3, Svelte 5

**Primary Dependencies**: existing stack only: foliate-js (DR-0017), Bits UI, Lucide

**Storage**: `localStorage` `longshelf.reader.v1` gains one field ([data-model](data-model.md)). No
server or database change.

**Testing**: Vitest for `place-numbers.ts` and the settings; Playwright (`reader.spec.ts`) with axe

**Target Platform**: the Longshelf PWA on phone, tablet and laptop; private and public builds

**Project Type**: web app (`apps/web`)

**Performance Goals**: working out the number after a turn takes under 10 ms (measured: under 3 ms);
Contents shows its numbers within a second in the largest book

**Constraints**: WCAG 2.2 AA in three themes, works offline, no new dependency, no change to the
vendored engine

**Scale/Scope**: one new module, one new component, four changed components, one settings field

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan meets it |
| --- | --- |
| I. Calm and low-load | One quiet line replaces a percent, a countdown and a button. Jumps are reversible with one tap. The margin number is off by default. No motion added. |
| II. Outcomes over ceremony | Ships the owner's complaint first (US1); each story is checked against a success criterion. |
| III. Dual interface | Single-user reader; no operator view needed. |
| IV. What, not how | The spec names behaviour; modules and engine calls are chosen here. One exception: FR-003 names 1,500 bytes, kept because the owner locked it. |
| V. Adopt before building | Kindle, Kobo, KOReader, Readest and the W3C draft were assessed (R2). The engine's own counting and page lookup are reused. |
| VI. Decisions recorded | Spec 013 amends spec 002 with pointers both ways. No DR: no technology changes. |
| VII. Challenger before locking | Two councils, with a Contrarian seat in each; the owner decided (R3, R4). |
| VIII. Cite or mark assumption | Sources and measurements in research. |
| IX. Economy | No dependency and no cost. |
| X. Solo-operable | Nothing needs a second person. |
| XI. Honest by construction | "Page" is used only for real print pages. |

Project principles (CLAUDE.md): few moving parts; no new dependency; device-agnostic (no Kobo logic);
Calibre untouched. **Gate: pass.**

Re-check after design: still passes. The one added moving part is reading the older print list (R7),
about 15 lines. Without it no book in the public library would show a page.

## Project Structure

### Documentation (this feature)

```text
specs/013-reader-progress/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/reader-progress.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/src/
├── lib/reader/
│   ├── place-numbers.ts        # new: pages or locations, place to number, number to place
│   ├── place-numbers.test.ts   # new
│   ├── settings.ts             # new field: placeNumber
│   ├── foliate.d.ts            # types for the engine calls used
│   └── Reader.svelte           # opens the book first, reports the number and turns left
├── lib/components/
│   ├── ReaderChrome.svelte     # the one line, the bar, chapter name on phones
│   ├── GoToPlace.svelte        # new: the small box
│   ├── ContentsPanel.svelte    # numbers, total, the note, ink instead of oxblood
│   ├── KoboNotice.svelte       # no percentage
│   └── TextPanel.svelte        # the switch, after Justify
├── routes/read/[id]/+page.svelte   # wiring, Back to, the margin number, Escape
└── routes/design/              # reader-chrome, contents-panel, kobo-notice updated; go-to-place new
apps/web/tests/e2e/reader.spec.ts
apps/web/DESIGN.md              # the oxblood and other-device rules, for the reader
```

**Structure Decision**: everything stays in `apps/web`. The counting sits in one plain module so it can
be tested without a browser page. The wiring in the reader route that only served the Story so far
button goes with the button; the recap code itself is parked and left alone.

## Build order

1. **US1 with locations.** The line, bar, turns left, chapter name on phones, Kobo notice, Escape.
   This alone answers the complaint and can ship by itself.
2. **US5, pages.** Print lists, the trust rule, "After page N".
3. **US2, Go to**, then **US3, Contents**. Both use the module from 1 and 2.
4. **US4, the margin number.**
5. DESIGN.md, spec check on three real print-numbered books, the owner's look on a phone.

## Complexity Tracking

No constitution violations to justify.
