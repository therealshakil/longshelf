---
version: 1
slug: "src-routes-library-page-svelte"
primary_target: "src/routes/library/+page.svelte"
related_targets: ["src/routes/library/authors/[id]", "src/routes/library/shelf/[id]"]
---

# Library

Superseded for the Library page itself by the front-page brief (`src-routes-page-svelte.md`, spec 011, DR-0016): the Library is now `/`. This brief still governs the author and shelf pages.

Scope: the library page (`/library`, Operate) plus the author page and the shelf page (one collection or genre). Same world as Home.
Audience and job: the owner finding a book that is not in progress, by recency, author, genre, collection or title, plus news issues fetched by Calibre.
Constraints: WCAG 2.2 AA, 3px focus ring, light and dark, no decorative motion, sizes in rem.
Approved design (owner, 2026-11-18, live review): `design-mocks/library.html`, `design-mocks/author.html`, `design-mocks/shelf.html`, and the book page `design-mocks/book.html` (route `/library/book/[id]`).
Offline mode (owner approved 2026-11-28): `design-mocks/offline-mode.html`. Icon-only Download on the book page (ring while downloading, filled tick when on the device, menu to remove); a Downloaded tab, last and icon only, after a hairline, sticky at the right on phones; offline, books not on the device keep their place with a faded cover and "Needs a connection", in shelves and search; a monochrome typeset binding where no cover is available (first letter at small sizes).

## Direction contract

THESIS: One calm library with plain tabs, ordered by how the owner actually looks for books; covers carry the page, notes stay quiet. Refuses filter-panel catalogues and dashboard counts.
OWN-WORLD: Home's world unchanged: grained paper, near-black ink, one oxblood accent for progress and links, Literata headings and titles, Atkinson apparatus, hairline rules, no cards. Read status on every tile: nothing at 0%, "N% read" in oxblood, "Finished" plain.
STORY: The owner opens the library, sees what arrived recently, or goes by author, genre, collection, news or the full A–Z list, and opens a book, an author or a shelf.
FIRST VIEWPORT: Header shared with Home (Library current). "Library" heading with book count. Tabs in this order: Recently added (default, grouped This week / Earlier), Authors (three-column list of names with counts, linking to author pages), Genres (AI-suggested, quiet promote note at the bottom), Collections (fanned three-cover stacks, quiet Calibre note at the bottom), News & magazines (one row per publication, issues newest first, New marks), All Books (title A–Z with a vertical scrubbable letter rail on the right).
FORM: Extension of the Home direction (seed:2979d04dc0dbed50, inherited from Home's brief; no recorded roll output for it survives on this machine, so it can't be checked, noted in the spec 006 finish review 2026-11-28), shaped in live review. Author page: portrait, life dates, short sourced bio, "In your library" grid, bibliography with owned / not-owned states. Shelf page: breadcrumb, name, count, Title / Author / Recently added sort, grid. Book page: cover, title, author link, subtitle, publication line; the Home progress table; Continue reading, Downloaded (toggle), Story so far, more menu; description from Calibre; genres as solid (Calibre) and dashed (AI, Promote / remove) chips; details; More like this with reasons.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance. Discharged for offline mode: finish review 2026-11-29, verdict ship; DESIGN.md recorded (Cover, Download Button, Downloaded tab, Offline Marking, `--r-cover-away`).

## Public library: writer page and writers row (spec 008 amendment 2)

Approved design (owner, 2026-11-30): `design-mocks/showcase.html` parts 1 and 2. Mode: Read for the writer page, Operate for the row.
Audience and job: a visitor, often on a phone, who may not know the names yet, finding out who a writer was and what of theirs they can read here.
Direction contract: the library's own world, unchanged (no new colour, face or radius); the writer page is the author page at more length. Portrait with credit, dates in weight, the whole Wikipedia introduction in Literata with its article and licence named, Books here, then `WriterMore`: Not here yet (plain reason, no store links) beside Life and places, Related writers in this library (portraits) and beyond it (leaving-the-site mark), Read more pills. A part with nothing found is left out. The row: faces and names under the heading, scrolling sideways until ten names fit (container query, not viewport).
Built 2026-12-01 from the mock's markup and tokens (code-led: the mock is HTML in the project's own tokens, so no image comp round). Two stated departures: "Books here", not the mock's "Her books here", because the library holds no pronouns for its writers; reasons sit under the title on phones so long reasons don't squeeze titles. Catalogue: `/design/writer-more`, `/design/writers-row`. Finish review: with T039.
