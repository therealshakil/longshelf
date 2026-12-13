# Implementation Plan: Drag the progress bar

**Branch**: `014-reader-scrub` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-reader-scrub/spec.md` (locked 2026-12-12)

## Summary

The thin bar becomes a control. Dragging it, tapping it or using the keyboard moves a label, not the page;
letting go opens the place through the same code as Go to. The counting module gains a list of **spots**,
one per place number, each with its position along the bar. Back learns what a run of moves is.

## Technical Context

**Language/Version**: TypeScript, SvelteKit 3, Svelte 5

**Primary Dependencies**: existing stack only

**Storage**: none. No server, database or settings change

**Testing**: Vitest for the spots and the words; Playwright with axe for the rest

**Target Platform**: the Longshelf PWA on phone, tablet and laptop; private and public builds

**Project Type**: web app (`apps/web`)

**Performance Goals**: the label follows the finger without waiting on the book; words within half a second
of a pause

**Constraints**: WCAG 2.2 AA in three themes, works offline, no new dependency, no change to the vendored
engine

**Scale/Scope**: one new component, four changed files, one catalogue page

## Decisions

- **D1. Spots.** Location books have one per location. Print books have one per listed page, spread evenly
  through the file each page starts in, since exact positions need unpacking. Before the first page there
  is one spot, the start of the book; after the last file with pages, one per location. Letting go opens the spot's own place,
  so the number always matches (FR-008).
- **D2. A native slider underneath.** Keyboard and screen readers use a real, invisible `<input type="range">`.
  Pointers use our own handling, because a native slider moves as it's dragged with no way to cancel, and on
  iPhones it ignores a tap on the track. This answers most of W3C's warning about hand-made sliders.
- **D3. Open button.** With keys, the right side shows "Open location 600" in place of the drag hint. It's a real
  button, so a screen reader without an Enter key can finish too.
- **D4. Words.** Read from the chapter's file after a 150 ms pause. A location that falls mid-sentence moves
  to the next sentence start close by. The book opens at those same words, so they're on the screen.
- **D5. Chapters while moving** come from the file each contents entry starts in. Files holding several entries
  are read once, on the first drag, for exact starts.
- **D6. A run of moves** ends when the reader leaves the place it landed on. The reader already tracks that, to
  keep the number asked for (spec 013 R10), so Back asks it.
- **D7. Near your own place**, within 4px of the dot, the label shows your own place and letting go does nothing.
- **D8. A visible letter.** Every place handed to the engine covers one visible letter. A bare point just before
  italics can make it open the start of the file instead. This fixes Go to as well.

## Constitution Check

| Principle                      | How this plan meets it                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| I. Calm and low-load           | The page stays still; nothing animates; every move is undone by one tap, and a drag can be cancelled. |
| II. Outcomes over ceremony     | Data model, contract and quickstart are folded into this plan: there is no stored data or API.        |
| III. Dual interface            | Single-user reader; no operator view needed.                                                          |
| IV. What, not how              | Choices are here, not in the spec.                                                                    |
| V. Adopt before building       | Kobo, Kindle and Readest assessed; the browser's own slider and the Go to code are reused.            |
| VI. Decisions recorded         | Spec 014 amends spec 013, with pointers both ways. No DR: no technology changes.                      |
| VII. Challenger before locking | Council with a Contrarian; the owner decided.                                                         |
| VIII. Cite or mark assumption  | Sources and measurements in research.                                                                 |
| IX. Economy                    | No dependency, no cost.                                                                               |
| X. Solo-operable               | Yes.                                                                                                  |
| XI. Honest by construction     | The number shown is the number opened.                                                                |

**Gate: pass.**

## Project Structure

```text
apps/web/src/
├── lib/reader/place-numbers.ts (+ test)   # spots, nearest spot, words
├── lib/reader/Reader.svelte               # spots, chapters, words, go to a spot, still at the landing?
├── lib/components/ProgressBar.svelte      # new: bar, dot, label, slider
├── lib/components/ReaderChrome.svelte     # hosts it
├── routes/read/[id]/+page.svelte          # wiring, Escape, runs of moves, room under the text
└── routes/design/progress-bar/            # new catalogue page
apps/web/tests/e2e/reader-scrub.spec.ts    # new
```
