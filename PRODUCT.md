# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Longshelf runs as two kinds of library from the same code (spec 008, DR-0015).
When a design choice favours one over the other, the public library comes first (owner, 2026-11-30).

- **Public library visitors (first):** readers of African descent looking for their own literary history, at `diaspora.longshelf.org`. They arrive from a link with no account, often on a phone, and want to find, trust and read books by writers of African descent. Many won't know the writers' names yet.
- **The owner (private library):** one person per deployment. They are neurodivergent. They read on a phone, a tablet and a laptop through the web app, and on a Kobo Libra 2. Their job is to browse a Calibre library of about 700 books, read in the browser, often offline, and pick up where they left off on any device.

## Product Purpose
Longshelf mirrors a Calibre library to the web, with a reader (an installable PWA that works offline).

- **Public library:** a complete, free library of public-domain books by writers of African descent, with its own collections. Its first release holds 451 books by 123 writers in nine languages. Success means a visitor finds a book that matters to them and reads it, with no barrier and nothing asked of them.
- **Private library:** the owner's own Calibre library, with reading progress synced both ways with the e-reader. Success means the owner opens any book on any device at the right place without thinking about it.

In both, Calibre on the owner's desktop stays the only place books are managed.

## Positioning
- The public library is a library of its own, not a general public-domain site with one shelf: nothing unrelated is added (DR-0015). Each book names its source edition and licence.
- The private library is a self-hosted mirror that keeps Calibre as the source of truth. Progress from each device is kept separately and offered ("Kobo: 63%, ch. 12. Jump there?"), never overwritten silently.

## Operating Context
- Books are managed in Calibre on a Linux desktop. The `longshelf` CLI uploads each library to its own deployment (named targets; each mirror accepts only the Calibre library it was first filled from).
- The public library's Calibre library is built by `longshelf fill` from `docs/showcase/first-release.csv`, from Standard Ebooks, Project Gutenberg and Documenting the American South. Each 1 January, the next year's books become eligible.
- The public library is open to anyone. The private library sits behind Cloudflare Access, with a long session so it works offline.
- Both run on Cloudflare's free allowances in one account. At the daily limit the public library rests until the next day rather than run up a bill.
- Reading sessions are long and focused, often in low light, on small screens as often as large ones.

## Capabilities and Constraints
- Both: library browsing and plain search, book pages, offline download, an EPUB/KEPUB/PDF reader (foliate-js).
- Private only: two-way progress sync with the Kobo through Calibre, and AI features (summaries, suggestions, genre suggestions). Author details from Open Library and Wikidata (spec 007) run on the private library today.
- Public only: About page with the US public-domain rule and a takedown contact; each book's source and licence, with the credit DocSouth's CC BY licence asks for. No accounts, no cookies, no AI, no place sync; a visitor's place stays in their browser.
- Public author pages (spec 008 amendment 2, locked 2026-11-30): writers are a main way into the public library, with longer bios from Wikipedia, dates and places, their works here and not here yet, related writers (modern ones linking out), and links to archives. Words come from the automatic lookup only.
- Only books that are public domain in the US go in the public library, and only where the person is the author, not an editor or translator (DR-0011).
- Follows the system light/dark and reduced-motion settings. Sizes are in `rem`, so browser zoom and text size work everywhere.
- Not built: editing metadata, accounts for visitors, replacing Calibre's device driver. In-app appearance settings are deferred.
- Stack and architecture: `docs/DESIGN.md` and `AGENTS.md`.

## Brand Commitments
- Name: Longshelf. The public library is **Longshelf Diaspora**, with the line "Writers of African descent, in the public domain" (owner, 2026-11-30).
- calm-ds (v0.1.0) is guidance, not binding (owner, 2026-11-18): quiet senses, predictable, one thing at a time, no pressure, plain words.
- Plain-words voice: no marketing claims, no exclamation, and no "AI-ish" copy. The public library states its limits honestly (for example, that its Africa shelf is still small).

## Evidence on Hand
- The public library's real list: `docs/showcase/first-release.csv` and `first-release.md` (counts, regions, languages, notable works).
- Standard Ebooks covers in `design-mocks/se-covers/` (public domain). Books without a cover use the typeset binding (spec 006).
- Approved mocks in `design-mocks/`; the showcase mock (`showcase.html`) was approved 2026-11-30.
- No testimonials, visitor numbers or metrics exist. Don't fabricate any. Mocks use licence-free data only, never the owner's own library.

## Product Principles
1. Get out of the way of reading: the book is the interface, and the chrome appears only when asked for.
2. Nothing between a visitor and a book: no account, no tracking beyond basic visit counts, no cost to anyone.
3. Say where every book came from and what may be done with it.
4. Never lose a reader's place, and never overwrite it silently.
5. Same place, same behaviour, on every device; low maintenance, few moving parts.

## Accessibility & Inclusion
- WCAG 2.2 AA as a minimum on both libraries. Text contrast is checked by tests, and axe runs in light and dark.
- Neurodivergent-friendly: low sensory load, no autoplaying or decorative motion, honour `prefers-reduced-motion`, and no time pressure or countdowns.
- Visible 3px focus ring, targets of at least 24px, and plain-language labels.
- The public library holds books in nine languages; pages and the reader must handle each, including accented titles.
