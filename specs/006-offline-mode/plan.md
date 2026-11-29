# Implementation Plan: Offline mode

**Branch**: `006-offline-mode` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-offline-mode/spec.md` (locked 2026-11-28)

## Summary

Build the approved mock ([design-mocks/offline-mode.html](../../design-mocks/offline-mode.html)) on top of spec 004's downloads. One shared offline signal from the root layout drives the marking of books that won't open (R1, R7). A new `Cover` component replaces every hand-drawn cover and falls back to a typeset binding (R4). `DownloadButton` becomes an icon button with a progress ring and a small menu, and also keeps the book's cover (R3, R5). The Library gains a last, icon-only Downloaded tab listing this device's downloads (R2, R6). No server changes, no new dependencies.

## Technical Context

**Language/Version**: TypeScript, Svelte 5 (runes), SvelteKit 3

**Primary Dependencies**: existing only: `@lucide/svelte` icons, Tailwind v4 tokens (`--r-*`)

**Storage**: Cache Storage `books-v1` (downloads, spec 004) and `covers-v1` (covers, spec 003). Nothing new.

**Testing**: Vitest (units), Playwright + axe (e2e, a11y matrix), `pnpm design:compare`

**Target Platform**: the installed PWA on Android and iPhone; desktop browsers

**Project Type**: web app (`apps/web`)

**Performance Goals**: no extra network on page load; the Downloaded tab lists 50 downloads without a visible wait (one Cache Storage read, as the storage page does today)

**Constraints**: works fully offline; WCAG 2.2 AA; 44px targets; no decorative motion; light, dark and Night

**Scale/Scope**: about 700 books; 8 components touched, 2 new (`Cover`, `connection`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Calm & low-load | Pass | Marks books before a dead end; nothing hidden or reordered; one tap never removes a download; no motion beyond the ring following real progress. |
| II. Outcomes over ceremony | Pass | Gates are the e2e spec and the owner's phone check (SC-006). |
| III. Dual interface | Pass | Owner: the app. Operator: the storage page and the Downloaded tab show what is on a device. |
| IV. What, not how | Pass | Spec is tool-free; choices are here and in research.md. |
| V. Adopt before building | Pass | Platform Cache Storage, CSS container queries, existing icons and spec 004 storage code. Nothing hand-rolled where a standard exists. |
| VI. Decisions recorded | Pass | No DR needed: no new technology or recurring cost; research.md records the choices. |
| VII. Challenger before locking | Pass (same session) | Counter-cases in research.md. The owner rules on this plan. |
| VIII. Cite or mark assumption | Pass | MDN cited; one ASSUMPTION (Night contrast) with a checking task. |
| IX. Economy | Pass | £0; no new dependencies; mostly reuse. |
| X. Solo-operable | Pass | Nothing new to operate or deploy beyond the usual `pnpm run deploy`. |
| XI. Honest by construction | Pass | The Downloaded tab and storage page state exactly what is kept on the device. |

Re-check after Phase 1: no violations. Risks to watch:
- A sticky tab inside a horizontally scrolling row on iOS Safari (checked in the a11y matrix at 390px and by the owner).
- Cover `onerror` firing late on slow networks: the binding shows until the image arrives, then swaps without shift.

## Project Structure

### Documentation (this feature)

```text
specs/006-offline-mode/
├── spec.md
├── plan.md                  # this file
├── research.md              # R1–R7, challenger
├── data-model.md
├── quickstart.md
├── contracts/ui.md
├── checklists/requirements.md
└── tasks.md                 # next: /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/src/
├── lib/offline/
│   ├── connection.svelte.ts      # new: shared offline signal (R1)
│   ├── downloads.ts              # + keep the cover on download (R5)
│   └── on-device.svelte.ts       # unchanged
├── lib/components/
│   ├── Cover.svelte              # new: image or typeset binding (R4)
│   ├── DownloadButton.svelte     # rewritten: icon, ring, menu (R3)
│   ├── BookHeader.svelte         # More menu trimmed; size into Details
│   ├── LibraryTabs.svelte        # + Downloaded tab, last, icon only (R6)
│   ├── BookTile.svelte           # Cover + away marking (R7)
│   ├── SearchResults.svelte      # Cover + away / on this device (R7)
│   ├── LedgerRow.svelte, CurrentBook.svelte, PeriodicalRow.svelte, CollectionStack.svelte  # Cover
│   └── OfflineNote.svelte        # count + link to Downloaded
├── routes/+layout.svelte         # writes the offline signal
├── routes/library/+page.svelte   # Downloaded panel (R2)
├── routes/book/[id]/+page.svelte # size in Details
└── routes/design/                # catalogue pages for Cover and the new DownloadButton states

apps/web/tests/
├── unit/cover-initial.test.ts, downloaded-order.test.ts
└── e2e/offline-mode.spec.ts
```

**Structure Decision**: all work is in `apps/web`, inside the existing component and offline modules. The design catalogue gains entries for `Cover` and the reworked Download control (the catalogue rule: every component has a design page).

## Complexity Tracking

No violations to justify.
