# DR-0017: foliate-js from Readest's fork

Status: **accepted** (owner, 2026-12-10: "complete the foliate work to prod").
Changes the source of the reader engine named in `CLAUDE.md` and `docs/DESIGN.md`; the pinning and the one `Reader.svelte` wrapper stay.

## Context

The reader runs on foliate-js, a pinned git submodule in `vendor/foliate-js`.
Upstream ([johnfactotum/foliate-js](https://github.com/johnfactotum/foliate-js)) last changed on 1 May 2026.
[Readest](https://github.com/readest/readest) keeps a fork ([readest/foliate-js](https://github.com/readest/foliate-js)) that it ships in its own reader.
Between upstream's last commit and the fork's commit of 9 December 2026 there are 345 commits, most by Readest's maintainer.
Most are fixes to paginated reading (page turns and jumps that outrun a page's load, images that open a chapter, keeping the place when styles change), footnotes, and EPUBs that don't parse cleanly.
Those are the parts Longshelf uses.
Spec 010 (reader text settings) listed this move as a separate, reversible change.

## Options

| Option | What it means | Verdict |
|---|---|---|
| **Readest's fork (chosen)** | Point the submodule at the fork, pinned to one commit | Active, same MIT licence and API; two build aliases |
| Stay on upstream | No change | Quiet since May; misses the paginator and footnote fixes |
| Cherry-pick fixes | Keep upstream and carry chosen patches | A private fork to maintain, against principle 1 |

## Decision

- `.gitmodules` points at `https://github.com/readest/foliate-js`, pinned to `f4d5338` (2026-12-09).
- Two imports only Readest's build resolves are aliased in `apps/web/vite.config.ts` to an empty module, `apps/web/src/lib/reader/foliate-unused.js`: `@pdfjs/pdf.min.mjs` (PDF, which Longshelf never opens) and `construct-style-sheets-polyfill` (fixed-layout books; every supported browser has `adoptedStyleSheets`).
- Updating stays a deliberate step: move the pin, run the full e2e suite and the reader's accessibility checks, look at a book in both page modes.

## Consequences

- Same licence (MIT, copyright John Factotum), so nothing changes for redistribution.
- The fork follows Readest's needs. A change there that breaks Longshelf shows up when the pin moves, not before.
- To go back: point `.gitmodules` at upstream, pin `78914ae`, and drop the two aliases.

## Checked (2026-12-10)

Typecheck; all unit tests; the full everyday e2e suite (71 passed, 1 skipped as before); the reader's accessibility checks (10 passed); Middlemarch opened at 390 and 1280px in Scroll and Turn pages, three pages turned, no errors.
