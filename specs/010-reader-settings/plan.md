# Implementation Plan: Reader text settings

**Branch**: `worktree-reader-improvements` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-reader-settings/spec.md` (locked 2026-12-01)

Resuming note: run Spec Kit commands from this worktree
(`/home/shakil/Projects/ribbon/.claude/worktrees/reader-improvements`). `.specify/feature.json`
points at `specs/010-reader-settings`.

## Summary

The Text panel becomes a bottom sheet on phones and stays a right-hand sheet on wider screens,
using the existing Bits UI sheet with a transparent overlay (research R9). Option rows become one
equal-width line (R10). The first view holds a size stepper, six font tiles, three theme tiles and
the page switch. More holds line spacing, margins, weight, letter spacing, Justify and Book's own
fonts.

Four new OFL fonts are self-hosted in `static/reading-fonts/`, which the service worker leaves out
of the shell. A new `fonts-v1` cache keeps each one the first time it's used (R1, R2). The tiles
preview each font from a two-glyph subset of a few KB (R3). Sizes move to pixels, and saved
indices map across (R4). Weight, spacing, Justify and Book's own fonts are rules in the book
stylesheet (R5–R8). No dependency is added.

## Technical Context

**Language/Version**: TypeScript, SvelteKit 3, Svelte 5

**Primary Dependencies**: existing stack only: Bits UI sheet, foliate-js. fontTools is used once,
outside the project, to prepare font files (R2, R3).

**Storage**: `localStorage` `longshelf.reader.v1` (extended, [data-model](data-model.md)); Cache
Storage `fonts-v1` (new).

**Testing**: Vitest (`settings.test.ts`, a new `reader-styles.test.ts`), Playwright
(`reader.spec.ts` plus axe).

**Target Platform**: the Longshelf PWA on phone, tablet and laptop browsers; both private and public
builds.

**Project Type**: web app (`apps/web`).

**Performance Goals**: no new bytes for a reader who keeps the defaults (SC-004); each new font is
fetched once, then served from the cache.

**Constraints**: WCAG 2.2 AA in three themes, 3px focus ring, reduced motion, no new runtime
dependency, no change to place sync or the chapter-opening typography.

**Scale/Scope**: one panel, two new small components, one stylesheet builder, a service worker
route, about 2 MB of font files in the repo.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan meets it |
| --- | --- |
| I. Calm and low-load | Fewer controls on the first view; More is closed by default; Back to the defaults with no confirmation because every change is one tap to reverse; reduced motion respected; no countdowns or prompts. |
| II. Outcomes over ceremony | Fixes the reported phone breakage first (US1); each task is tested against the spec's success criteria. |
| III. Dual interface | Single-user reader; no operator view needed. |
| IV. What, not how | The spec names behaviour; tools and files are chosen here and in research. |
| V. Adopt before building | Other readers and Readium/Thorium Web were assessed (research artifact); the existing reader and sheet are reused. |
| VI. Decisions recorded | Spec 010 amends spec 002 FR-004 and FR-009 with pointers both ways; no new DR, since no technology choice changes. |
| VII. Challenger before locking | The design was reviewed and approved by the owner; the spec was locked by the owner. The change is reversible (settings default to today's look). |
| VIII. Cite or mark assumption | Sources in research; spacing values marked ASSUMPTION (R6). |
| IX. Economy | No dependency, no cost; fonts load only when chosen. |
| X. Solo-operable | Nothing needs a second person. |
| XI. Honest by construction | No tracking; settings stay on the device. |

Project principles (CLAUDE.md): few moving parts and web standards (native radios, `<details>`,
CSS hyphenation); no new dependency; Calibre untouched. **Gate: pass.**

Re-check after design: still passes. The one new moving part is the `fonts-v1` route in the service
worker, which follows the same pattern as `covers-v1`.

## Project Structure

### Documentation (this feature)

```text
specs/010-reader-settings/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/text-sheet.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── static/
│   ├── fonts/preview/          # new: six two-glyph previews (precached)
│   └── reading-fonts/          # new: Source Serif 4, EB Garamond, Gentium Book Plus, OpenDyslexic + OFL texts + README
├── src/
│   ├── service-worker.ts       # leave /reading-fonts/ out of the shell; fonts-v1 cache-first route
│   ├── lib/reader/
│   │   ├── settings.ts         # new fields, pixel sizes, old-index mapping
│   │   ├── fonts.ts            # new: the reading-font table
│   │   ├── reader-styles.ts    # weight, letters, justify, own fonts; only the chosen @font-face
│   │   └── Reader.svelte       # re-apply on the new fields; set lang on sections without one
│   ├── lib/components/
│   │   ├── TextPanel.svelte    # the sheet: side by width, first view, More
│   │   ├── Segmented.svelte    # one equal-width row, no wrap
│   │   ├── ChoiceTiles.svelte  # new: font and theme tiles
│   │   └── ui/sheet/sheet-content.svelte  # prop for a transparent overlay
│   └── routes/design/segmented/   # gallery page updated
└── tests/e2e/reader.spec.ts    # sheet, settings, offline font, axe
```

**Structure Decision**: everything stays in `apps/web`. The reading-font table is the one new
module. The two new components are the smallest split that keeps `TextPanel` readable.

## Complexity Tracking

No constitution violations to justify.
