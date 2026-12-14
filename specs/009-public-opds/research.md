# Research: Public OPDS catalogue

Spec 009, locked 2026-12-09. Desk research from 2026-11-29 is in `docs/PLAN.md` (Spike: OPDS); this
file records the decisions the plan rests on. Each one names what it rests on, or is marked
ASSUMPTION with the task that checks it.

## R1. Render feed pages in the Worker from small D1 queries, cached per catalogue

**Decision.** Each feed page is a SvelteKit server route under `/opds` that reads only the rows it
needs from D1 (`book`, `book_file`, `catalog`), builds Atom XML with template strings and one escape
function, and stores the answer in the Workers Cache API. The cache key carries the catalogue's
SHA-256 (the `catalog` table), so a new upload makes new keys and old answers age out (FR-013).
The same SHA is the page's ETag, so apps that ask again get `304 Not Modified`.

**Why.**
- The free plan allows 10 ms of CPU a request ([Workers limits][wl]). Parsing the whole catalogue
  took 8 ms warm and 19 ms cold for 670 records (`docs/PLAN.md`, spike log spec 003 T003), so a feed
  page must never parse the whole catalogue. A page of 25 books parses 25 metadata rows.
- Lists that need every book (authors, genres, collections) are answered by SQL over the stored
  JSON (`json_each` on `book.metadata`), so D1 does the work, not the Worker. D1 supports SQLite's
  JSON functions ([D1 JSON][dj]).
- Template strings need no dependency (Longshelf principle 4; the Subtraction Ladder's stdlib rung).

**Alternatives.**
- **Pre-render every page in the CLI at upload** and stream them from R2. No CPU risk, but it ties
  the upload to the feed, needs the library's name and address at upload time, and can't cover
  search. Kept as the fallback if the first task measures pages over the limit.
- **Parse the whole catalogue once per isolate and keep it in memory.** Fast when warm, but a cold
  isolate pays the full parse on any page. Rejected for browsing; considered for search (R3).
- **An XML library** (for example `xmlbuilder2`). Not needed for a fixed, small vocabulary.

**Challenger.** "Hand-built XML will be invalid somewhere a library would have caught it." Ruling:
accepted as a risk, met by a validity check of every page type in the tests (R6), and by escaping in
one place.

ASSUMPTION, checked in the first task: a feed page of 25 entries, and the authors list over all books, each
stay under 10 ms of CPU, measured with `wrangler tail` on the deployed public library.

## R2. Feed shape: OPDS 1.2, root-relative links, entries complete in place

**Decision.**
- A navigation feed at `/opds` and acquisition feeds below it (contract: `contracts/opds.md`).
- Book entries are complete in the acquisition feeds, with no separate entry documents, which
  OPDS 1.2 allows ([OPDS 1.2, 5.1][o12]).
- Links are root-relative (`/opds/...`, `/api/files/...`), so a page doesn't depend on the address it
  was reached at, and a second library needs no setting for it (FR-010). Relative references
  resolve against the document's address per Atom and RFC 3986 ([RFC 4287 §2][a4], [RFC 3986 §5][r3]).
- Pages hold 25 entries, with `first`, `previous`, `next` and `last` links ([OPDS 1.2, 6][o12]).

**Why 25.** An e-reader's browser and KOReader's list fetch cover thumbnails per entry; a short page
opens quickly on slow wifi (SC-004). ASSUMPTION, checked by hand on KOReader (quickstart).

**Alternatives.** OPDS 2.0 (JSON): out of scope, no source confirms KOReader support (spec
Assumptions). Absolute links: need the address as a setting, and break behind another hostname.

## R3. Search: the site's MiniSearch rules, in the Worker, answers cached

**Decision.** `/opds/search?q=` runs the same search module as the site
(`apps/web/src/lib/search/book-search.ts`, DR-0008), so results match the site (FR-006). Its index
holds only titles, authors and tags, built from a slim query (`id`, title, subtitle, author names,
tags via `json_extract`), kept in the isolate's memory while it lives, and rebuilt when the
catalogue SHA changes. Answers are cached by query and catalogue SHA. An OpenSearch description at
`/opds/opensearch.xml` lets apps show their own search box ([OPDS 1.2, 8][o12]; [OpenSearch 1.1][os]).

**Why.** DR-0008 chose MiniSearch for typo tolerance; SQLite FTS5 found 5 of 10 test searches.
Searching the same index keeps the two promises the same.

**Challenger.** "Building the index in the Worker is the exact CPU cost DR-0008 moved to the
browser." Ruling: accepted with a fallback ladder, decided by the first task's measurement:
1. Index built per isolate from the slim query (preferred).
2. The CLI uploads a prebuilt MiniSearch index (`toJSON`) beside the catalogue; the Worker loads it
   (`MiniSearch.loadJSON`), which skips tokenising.
3. A `LIKE` search in D1 over titles and authors. This would break FR-006 (no typo tolerance), so it
   needs the owner's ruling before it's used.

**Measured and ruled (2026-12-10).** On the public library (`docs/PLAN.md`, spike log spec 009
T001): building the index costs 14–32 ms once per isolate, then each search 2–5 ms; loading a
serialized index costs 7–20 ms, so rung 2 is dropped. **Owner ruling:** rung 1, the site's search in
the Worker, accepting that the first search in a new isolate runs over 10 ms. Answers are cached by
query and catalogue SHA, so repeat searches cost nothing.

## R4. The private library serves no feed

**Decision.** Each `/opds` route returns 404 unless the build is public (`IS_PUBLIC`), the same
pattern as the About page. On the private library, Cloudflare Access still stands in front of every
path, so an anonymous request never reaches the Worker; a signed-in owner gets 404 (FR-012). The
gate adds `/opds` to the public reads only; private rules don't change. The access probe
(`pnpm --filter web test:access`) gains `/opds` paths (SC-006).

**Why.** Two independent locks, as spec 008 does for the About page and the gate.

## R5. Caching and the daily limit

**Decision.** Feed answers: `cache-control: public, max-age=300` (as the catalogue, spec 008), ETag
from the catalogue SHA, stored in the Cache API so repeat requests in a location cost no D1 read.
Files and covers keep their immutable caching (spec 008 R3).

At the daily request limit, the Worker can't answer at all; apps get Cloudflare's own error. That's
spec 008 R2's outcome, unchanged: FR-014's "short, plain message" is what Cloudflare shows. The cost
check in `docs/DEPLOY.md` gains a line for feed traffic (a task in tasks.md).

ASSUMPTION, checked with the cost check: reading-app traffic stays well inside the shared 100,000 requests a
day. KOReader fetches one page and its thumbnails per screen; a busy reader is hundreds of requests
a day.

## R6. Checking the feed is valid

**Decision.** A Vitest suite renders every page type from a small test catalogue, parses it with
`@xmldom/xmldom` (already in the workspace, `packages/sync-cli`; added to `apps/web` dev
dependencies only, approved by the owner 2026-12-09) and checks the OPDS 1.2 rules the clients depend on: namespaces, feed `id`,
`title`, `updated`, link relations and types, and each entry's acquisition links (SC-003). A full
schema check against the OPDS RELAX NG schema ([opds-spec][os1]) runs on demand
(`pnpm --filter web test:opds`), with `xmllint --relaxng`, never in build, push or deploy (owner:
fast tests only).

ASSUMPTION, checked when the schema check is set up: the OPDS 1.2 RELAX NG schema is available in a form `xmllint` reads
(RNG XML rather than compact RNC); if not, `trang` converts it once and the converted file is kept in
`apps/web/tests/opds/`.

**Revised 2026-12-10 (build).** No `xmllint` or `trang` here, and the schema is compact syntax
only, so the schema check uses `jing -c` (reads RNC directly; `apt install jing`). It runs inside
`pnpm --filter web test:opds <url>` against a real public library rather than a rendered test
catalogue: the e2e setup has no public build, and the live check also proves a real download.

## R7. Finding the feed: a footer link

**Decision.** The public footer (`SiteFooter.svelte`) gains "OPDS feed" in its row of links,
pointing at `/opds` (FR-015, owner 2026-12-09). The page head also carries the standard autodiscovery
link (`<link rel="alternate" type="application/atom+xml;profile=opds-catalog;kind=navigation">`),
so apps and browser add-ons that look for it find it ([OPDS 1.2, 10][o12]). A preview of the footer
is shown to the owner before it's built.

[wl]: https://developers.cloudflare.com/workers/platform/limits/
[dj]: https://developers.cloudflare.com/d1/sql-api/query-json/
[o12]: https://specs.opds.io/opds-1.2
[a4]: https://www.rfc-editor.org/rfc/rfc4287#section-2
[r3]: https://www.rfc-editor.org/rfc/rfc3986#section-5
[os]: https://github.com/dewitt/opensearch/blob/master/opensearch-1-1-draft-6.md
[os1]: https://github.com/opds-community/specs

## R8. A page about the feed (owner, 2026-12-10; for amendment 1)

The owner asked for a page in place of a raw footer link: a brief explanation, the feed address,
and how to add it in KOReader. A browser opening the feed itself shows XML or downloads a file.

**How others do it (read 2026-12-10).**
- **Standard Ebooks** has two pages. Its feeds page explains in one line: "OPDS feeds can be added to
  ereading apps on phones and tablets to search, browse, and download from our ebook catalog,
  directly in your ereader", and links Wikipedia for the term ([feeds][sef]). Its how-to page is
  16 collapsed sections, one per app, about 1,000 words, terse imperative steps with bold UI labels,
  and a line asking readers to report missing or stale instructions ([how-to][seh]). The address is
  plain or `<kbd>` text: no copy button, not a link. Its feed needs a members' login.
- **The Anarchist Library**: one page, about 170 words, the address as a code-styled link shown
  twice, three tested apps in order of preference, one screenshot-led procedure (FBReader) said to
  be "pretty much the same for all applications". It never says what OPDS is ([help][tal]).
- **KOReader's steps**, as Standard Ebooks gives them: the magnifying glass icon, "OPDS catalog", the
  top-left menu, "Add catalog", the address in the URL field, "Save" ([how-to][seh]). Kavita's wiki
  gives the same path ([kv]); Booklore's says File manager → Cloud storage ([bl]): menu places vary
  by KOReader version.
- **Gaps in all of them:** none says in plain words what a feed is for someone new to it, and none
  says what happens if you open the address in a browser.
- **Watch:** Project Gutenberg says its XML (OPDS 1) feeds are expected to retire in 2027 in favour
  of OPDS 2 ([pg]). Not a change for this spec (KOReader still reads OPDS 1); noted for later.

**Open questions for the debate:** where the page lives (its own address, or the feed's address
answering browsers with the page); how many apps to name beyond KOReader; a copy button or not;
whether the steps can stay accurate as apps change.

[sef]: https://standardebooks.org/feeds
[seh]: https://standardebooks.org/help/how-to-add-an-opds-feed-to-your-ereader
[tal]: https://theanarchistlibrary.org/help/opds
[kv]: https://wiki.kavitareader.com/guides/3rdparty/koreader/
[bl]: https://booklore-app.github.io/booklore-docs/docs/integration/opds
[pg]: https://www.gutenberg.org/ebooks/offline_catalogs

**Council (2026-12-10; three advisors on three models, one anonymous cross-review round).**
- **Where:** its own page, linked from the footer in place of a raw feed link. Unanimous, high
  after cross-review. Serving HTML at `/opds` to browsers risks a cached HTML answer reaching an
  app (edge caches and `Vary` unverified), and apps' `Accept` headers vary.
- **Apps:** KOReader steps only, plus one line that any app reading OPDS feeds works. The
  Contrarian moved here from KOReader plus Thorium, citing R8 (menu paths already differ by
  KOReader version; other apps' steps unverified).
- **Address:** plain text in `<code>` with `user-select: all` (one tap selects it), no script.
  The Contrarian moved here from a degrading copy button.
- **Staying accurate:** no screenshots, a "checked" date with the KOReader version, a link to
  KOReader's own guide, and a test that the address on the page is the feed's.
- **First line** (ND lens): "A feed is a list of free books that a reading app can browse and
  download for you."
- **Verify before building:** the KOReader menu path on the current release (checked by hand at
  T027); KOReader's user guide URL.

**Rewrite (2026-12-10; owner: the page "reads disjointed and built by AI").** Read Standard Ebooks'
[how to use our ebooks](https://standardebooks.org/help/how-to-use-our-ebooks) and Project
Gutenberg's [mobile how-to](https://www.gutenberg.org/help/mobile.html): both go file → device, in
plain second person, and neither mentions OPDS. A second council (editor, ND, Contrarian) agreed on
the faults: three headings over 90 words, OPDS defined before the reader knows what they can do,
"reads it well", a muted hedge line, "You don't need the feed" arriving last. It split on order:
single books first for newcomers (editor, ND), or the address first because the link says "OPDS
feed" (Contrarian). Facts corrected: KOReader on a Kindle needs a jailbreak
([MobileRead](https://wiki.mobileread.com/wiki/KOReader)); Send to Kindle has taken EPUB since 2022
([Vellum](https://blog.vellum.pub/2022/05/send-to-kindle-now-accepts-epub-files/)), so no Calibre
conversion. The order is shown to the owner as options in `design-mocks/opds-options.html`.

## R9. The footer link's name (owner, 2026-12-14; amendment 2)

The owner noticed that the link said "OPDS feed" while its page is titled "Read on your e-reader".

**Council.** Subtractor and ND/User (Claude Sonnet), Contrarian (Gemini 4 Neon medium). Round 2 went
to the Contrarian only, where the disagreement was.

- **Decision:** the link is "E-readers"; the page title and the `/opds-feed` address stay.
- **Why:** the page was rewritten around e-readers on 2026-12-10, so the link is what went stale.
  Reading apps still find the feed through the tag on every page.
- **Against:** people who know OPDS scan for that word. So the page's second heading is now
  "The whole library: OPDS feed". With that, the Contrarian changed sides.
- **Room:** "E-readers" is 63px wide and 76px is left on a 360px phone; "Read on your e-reader"
  is 144px and would wrap.
