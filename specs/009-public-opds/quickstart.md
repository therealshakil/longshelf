# Quickstart: checking the public OPDS feed

How to show the feed works. Details of each page are in `contracts/opds.md`.

## Automated (fast, part of `pnpm test` and `pnpm test:e2e`)

1. `pnpm test`: the feed unit tests render every page type from a test catalogue and check the OPDS
   1.2 rules (SC-003), search parity with the site's search (FR-006), paging past the end, and that
   books without files are left out.
2. `pnpm test:e2e` on a public build: fetch `/opds`, follow Authors to a book, download its EPUB
   through the acquisition link and compare its size with the feed's `length` (FR-016).
3. The same run on a private build: every `/opds` path answers 404 (FR-012).

## On demand

- `pnpm --filter web test:opds`: the full RELAX NG schema check of every page type (research R6).
- `pnpm --filter web test:access https://library.longshelf.app`: the probe now includes `/opds` and
  expects no feed (SC-006).

## By hand, once, recorded in the journal (SC-001, SC-002, SC-004)

Feed address: `https://diaspora.longshelf.org/opds`.

1. **KOReader** (e-reader, home wifi): add the catalogue, open Newest, then an author, then search
   for "douglass". Download an EPUB and open it. Time from adding the feed to an open book (under 2
   minutes) and each page's load (under 3 seconds).
2. **Moon+ Reader** (Android) and **Thorium** (desktop): add the feed, browse, search, download.
3. Check a DocSouth book shows its credit to UNC under CC BY 4.0 in at least one app.

## Expected

- No sign-in prompt anywhere.
- The library's name at the top of the feed.
- Covers on entries; books with KEPUB offer both formats, named apart.
