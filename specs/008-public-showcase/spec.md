# Feature Specification: Public showcase library

**Feature Branch**: `007-public-showcase` (spec renumbered to 008 on 2026-11-29, after author details merged as 007)

**Created**: 2026-11-28

**Status**: Locked (owner, 2026-11-29, after the amendment for a separate showcase Calibre library). Amendment 2 (author pages, below) locked by the owner 2026-11-30; mock approved the same day. Amendment 3 (reviewed writer facts) locked by the owner 2026-12-01. Amendment 4 (one writer page for both libraries) locked by the owner 2026-12-03. Amendment 5 (In its time) locked by the owner 2026-12-08, with the kind label mock approved the same day; FR-052 to FR-054 (first years) added by the owner the same day

**Input**: User description: "Spec 007, public showcase library. A second, public deployment of
Longshelf on its own subdomain that anyone can browse and read without signing in. It holds
public-domain books only, chosen by the owner to represent them; first collection is authors of
African descent (docs/showcase/african-descent.md), under the US public-domain rule (DR-0011). It
grows out of the spec 003 test library. Needs: a separate Worker, D1 and R2 so the private
library's data and keys never touch it; a public read-only mode (no Access, fail-closed gate off
for reading, ingest still locked to a service token); AI off or hard-capped; no personal reading
progress shown or synced; a takedown contact (DR-0011 mitigation); a recorded cost check since
public traffic counts against free allowances; each 1 January, books newly entering the US public
domain are added. Public domain only, no store links for in-copyright books (owner, 2026-11-25).
Only books where the person is the author count. Owner prefers new screens get mocks approved
before code."

## Where we start

Specs 003 and 004 already deliver, and this spec does not redo:
- A mirror of a Calibre library: the `longshelf` CLI uploads books, covers and metadata, and the
  web app browses, searches and reads them, online and offline.
- A licence-free test library, used for PR previews (DR-0012).
- Downloads for offline reading and a reading place kept on the device (spec 004).

What is missing: every part of the app sits behind the owner's sign-in, and it is built for one
reader. Nothing can be shown to anyone else. The showcase is the same app, run a second time,
with the sign-in removed for reading and the personal parts switched off.

Background: `docs/PLAN.md` (Phase 2, "Public showcase library"), DR-0011 (copyright rule),
journal entries 2026-11-24 and 2026-11-25 (collection research and owner rulings).

## Amendment 2 (locked 2026-11-30): author pages

Owner, 2026-11-30: "public library should definitely have author pages, even more in detail,
making it easy to explore an author." Product record updated the same day: the public library
comes first, for readers of African descent looking for their own literary history.

As locked, the public library has no author details: spec 007's lookups run for the private
library only, and the public build answers 404 for details and portraits. This amendment turns
them on for the public library, at more length, and makes authors a way into the library.

### User Story 5 - A visitor explores a writer (Priority: P1)

A visitor opens a writer's page. They see who the writer was: a portrait, when and where they
lived, and a few paragraphs about their life and work, each part naming its source. They see every
book of theirs in the library, and the writer's other known works marked as not here yet. They
follow a related writer, in the library or beyond it, and keep exploring.

**Why this priority**: Many visitors won't know the names yet. A writer's page is where a name
becomes a person and a reason to read.

**Independent Test**: On a public build seeded with a details document for a test author, open
the author from the front page, see the portrait, dates, places and bio with their sources, open
a book that is here, see a work that is not here yet, and follow a related writer.

**Acceptance Scenarios**:

1. **Given** the front page, **When** a visitor looks under the heading, **Then** they see a row
   of writers with portraits that leads to their pages, beside the Collections tab.
2. **Given** a writer with a Wikipedia article, **When** a visitor opens their page, **Then** they
   see its introduction at length, with the article named and linked, and the licence it is used
   under.
3. **Given** a writer with no portrait, article or dates found, **When** a visitor opens their
   page, **Then** it shows their books and what is known, with no empty boxes.
4. **Given** a known work that is not in the library, **When** it is listed, **Then** it says why
   in plain words (for example "Not here yet: free in the US by 2030"), and nothing
   links to buy it.
5. **Given** a related writer who is not in the library, for example a modern writer, **When** a
   visitor follows them, **Then** the link goes out to that writer's Wikipedia article, named as
   leaving the site.

### Functional requirements (amendment 2)

- **FR-025**: The public library MUST run the author lookups of spec 007, for its own library,
  with its own state and details document. The private library's lookups are unchanged.
- **FR-026**: Each public-library author MUST be matched to a Wikidata item from a reviewed list,
  not by name alone, so no page shows the wrong person. The list is built once from the showcase
  research (which found the authors through Wikidata), checked by the owner, and kept with it.
- **FR-027**: Words come from the automatic lookup only (owner, 2026-11-30): Wikidata for facts,
  Wikipedia for the bio. The bio MUST be the article's introduction, not a one-paragraph summary,
  and MUST name the article, link it, and give its licence (CC BY-SA 4.0).
- **FR-028**: A writer's page MUST show, where found: portrait, birth and death dates and places,
  and a short timeline of the places that shaped them.
- **FR-029**: A writer's page MUST list their books in the library, then their other known works
  as not here yet, each with its reason: "free in the US by <year>" where the latest date can be
  worked out (first published 1931 to 1977: the year plus 96; sooner if its copyright wasn't
  renewed), "a scan, waiting to be made readable" for cleared HathiTrust scans (first-release.md),
  otherwise "still in copyright" or "no free edition found yet". No store links (FR-010).
- **FR-030**: A writer's page MUST show related writers from Wikidata (same movement, influenced
  by, or influenced): those in the library link to their pages; those not in it, modern writers
  included, link out to their Wikipedia article and are marked as leaving the site.
- **FR-031**: A writer's page MUST link out to their Wikipedia article and their Library of
  Congress record and other named archives where Wikidata holds them.
- **FR-032**: The front page MUST offer an authors-first way in: a row of writers with portraits
  under the heading, leading to their pages, beside the Collections tab.
- **FR-033**: The lookups MUST stay within the free allowances shared with the private library
  (FR-016), and visitors' page views MUST never trigger an outside request (spec 007 SC-005).

### Success criteria (amendment 2)

- **SC-008**: Once the first fill is done, at least 90% of the public library's writers show a
  bio or a portrait (set by the owner 2026-12-01 after the coverage spike: 85% by name search alone,
  see `docs/PLAN.md`).
- **SC-009**: In the owner's hand check of every matched writer, none is the wrong person.
- **SC-010**: Opening a writer's page makes no request outside the library, other than
  Cloudflare's visit counts (automated check).

### What this changes elsewhere

- The public build stops answering 404 for `/api/details` and `/api/portraits/*`; the gate and its
  tests change with it (contract `gate-and-ingest.md`).
- A second lookups Worker, or the existing one run per library, with its own D1 and R2 bindings
  (to be settled in the plan).
- The mock (T002) gains the author page and the writers row before approval.
- Open question for the plan: whether the private library's author pages also get the longer bio
  and the new sections. Answered by amendment 4: one page for both, each part shown when found.

## Amendment 3 (locked 2026-12-01): reviewed writer facts

Why: a side agent noted, and the content reviewer's first run on Hurston's page confirmed, that
Wikidata's facts reach the pages unreviewed and some are wrong or misleading: edition dates
giving false "Still in copyright" reasons (Spunk, 1925, shown as 1985), loose movement tags
filling the related slots (Anna J. Cooper as Harlem Renaissance) while close ties drop out
(Langston Hughes), a patron shown as an influence, a letter listed as a work. Owner, 2026-12-01:
show fewer by rule, and keep a hide list for what still slips through ("Both"). Pins added the same day, for key ties.

### Functional requirements (amendment 3)

- **FR-034** (narrows FR-030; revised the same day, owner: "age isn't the important factor, it
  is not a list of contemporaries"): Related writers are direct ties first, from Wikidata's own
  links: wrote a work together, teacher or student, influence either way; in the library or
  beyond it. A shared movement only fills the library places left, from writers in this library,
  most books here first. Movement peers outside the library are not shown. Up to 6 in the library
  and 6 beyond it. (First drafted as "born within 20 years, nearest in age first", which still
  left Langston Hughes, Hurston's co-author, off her page.)
- **FR-035** (narrows FR-029): A work whose year is after the writer's death shows no reason,
  since that year is almost always a reprint, a collection or a posthumous first edition, and the
  US rule for those can't be read from the year alone. Letters are not listed as works.
- **FR-036** (owner, 2026-12-01: "we should handle these yearly updates on the 1 jan"; built the same day): The document is rebuilt on the first run of each new year (UTC), so "Free in the US by <year>"
  never outlives its year.
- **FR-037**: A review list in the repo (`docs/showcase/writer-review.csv`: author, action,
  field, value, reason, checked) can hide an entry (a related writer, a place, a work, or the
  description in the life line) or pin a related writer to the front. Only checked rows apply,
  as with the writers list. It removes or reorders what the lookups found, and never adds or
  rewrites (FR-027 holds). A changed list rebuilds the pages on the next run after deploy.
- **FR-038**: The content reviewer (`.claude/agents/content-reviewer.md`) reviews the pages after
  each fill and before release, and proposes review-list rows; the owner checks them. Corrections
  can also go to Wikidata itself, showing on the next refresh.

### Success criteria (amendment 3)

- **SC-011**: After the first fill, the reviewer's report on a sample of 20 writer pages, with
  the review list applied, has no `wrong` findings left (ASSUMPTION: 20 is enough to catch the
  repeating kinds).

## Amendment 4 (locked 2026-12-03): one writer page for both libraries

Owner, 2026-12-03: "I don't want the public and private libraries to use different
templates/markup. design for rich data, it will just be the public that get most of that
additional data rendered. The code should be the same though." Same words in both (owner, the
same day). This answers the open question under amendment 2 and reverses its "leaves the private
library's author pages as they are".

### Functional requirements (amendment 4)

- **FR-039**: Both libraries MUST render writer pages and the front-page writers row from the same
  markup and the same words, with no check of which library it is. Each part (portrait, dates and
  description, bio and its source, books here, not here yet, life and places, related writers,
  read more) shows when its data exists and is left out, not shown empty, when it doesn't. The
  public library shows more only because its lookups find more.
- **FR-040**: The words are the public library's: "Writers", "Books here", "Not here yet". A private
  library adds "N finished" to the life line when it has any.
- **FR-041** (keeps DR-0005's notable works, owner 2026-12-03: "we should put it back"): One
  "Notable works" list, by year, replaces amendment 2's "Not here yet" section in both libraries.
  A work in the library links to its book and shows its status (Reading, Finished), or "Here"
  when it has none, as on the public library. A work not in it is muted and shows "Not here yet",
  with its title linked out per FR-042.
- Access rules stay per library and are not markup: a public library never asks to sign in, and
  has no AI settings page.

- **FR-042** (owner, 2026-12-03, after a calm council: "link to the book on wikipedia" instead of
  "free in the US by"): A work not in the library links to its English Wikipedia article, marked as
  leaving the site, and shows no reason. A work with no article is a plain muted row. The article
  comes from the work's Wikidata item in the query the lookups already run. FR-029's reasons, and
  FR-036's yearly rebuild that kept them current, are withdrawn. Open Library work pages are not
  linked: they carry affiliate buy links, and these are the in-copyright works (FR-010).
- **FR-043** (owner, the same day: "link to open library too", "put pg back"): Read more holds,
  where Wikidata has them: Wikipedia, Project Gutenberg (more free books by the writer), Open
  Library (the writer's author page, P648), Library of Congress, SNAC and VIAF (P214). Wikidata is
  credited on the bio's source line, not repeated here. Goodreads is not linked
  (Amazon-owned, no open data; council 2026-12-03).

### Success criteria (amendment 4)

- **SC-012**: No Svelte component or page reads `IS_PUBLIC` (a grep).
- **SC-013**: A private-library author with only spec 007's short data renders on the shared page
  with no empty sections, checked in the design catalogue beside Hurston's rich page.

### What this changes elsewhere

- Spec 002 US3 and `design-mocks/author.html`: the private author page takes the writer page
  layout from `design-mocks/showcase.html` part 2. A preview is approved before code (part 2b).
- DR-0005 holds: notable works from Wikidata, shown on every author page that has them.
- FR-029's "Not here yet" section becomes rows in the notable works list, and its reasons go (FR-042).
- Both libraries' lookups (spec 007 and the public run) store the work's article and the new ids.
- Council record: research R12. To check during build: Open Library
  author pages carry no buy links (only work pages were checked); how many works have an article.
- The writers row shows on the private front page when its writers have portraits.

## Amendment 5 (locked 2026-12-08): In its time

From the description-sources research and council (`docs/showcase/description-sources.md`,
2026-12-07). The owner's choices, all 2026-12-07: option B of `design-mocks/in-its-time.html`;
no limit of one quotation; no period-language line above the passages; a credit may carry one
short sourced line, such as Keckley's "Edited by James Redpath". The owner approved passages for
29 books on the review page (`~/.local/share/longshelf/showcase-research/voices/choices.json`).

A book page can show dated, credited passages from the book's own time or about it: the
author's own preface, Black contemporaries' reviews and essays, period notices. They are quoted,
never paraphrased, and Claude writes none of the text.

### Functional requirements (amendment 5)

- **FR-044**: A book with passages MUST show an "In its time" section after About this book: a
  heading, the first passage open, and the rest behind one line that counts them and lists their
  years ("2 more passages 1921, 1925"; "One more passage" for one). A book with no description
  shows In its time in About's place, with no "no description" line. A book with no passages
  shows no section.
- **FR-045**: Each passage is a figure: the quotation as a blockquote, then the writer, the work
  (as a citation, linked to its public-domain source), and how the writer stood to the book, built
  from the years as in the mock: "In the book's preface, signed 1874" when the preface predates
  first publication, "In the book's preface, 1915" otherwise, and for others "Writing in 1921,
  92 years after the book appeared", adding ", looking back" at 30 years or more. The writer's
  name links to their writer page when the library has one.
- **FR-045a** (owner, 2026-12-08: "show kind"): Each passage shows its kind, as a short label from
  a fixed list: Preface (the author's own), Sponsor's introduction, Review, Essay, Literary
  history, Notice. The kind is set in the record when the passage is chosen, never guessed from
  the text. Where the label sits is settled in the mock before the build: an update to option B
  of `design-mocks/in-its-time.html`, reviewed live.
- **FR-046**: A credit MAY carry one short line from a named source where the authorship needs it
  (Keckley: "Edited by James Redpath"). It is shown as written, never generated.
- **FR-047**: A sponsor's preface (a white sponsor vouching for the author, such as Child for
  Jacobs) is used only when its credit says what it is, and never before the author's own words.
- **FR-048**: Passages are kept verbatim from the source text. Sentences picked from one passage
  that are not adjacent in the source are joined with " … ". Only the fixes listed in the record
  (such as a stray space before punctuation) are made, and each is listed.
- **FR-049**: Passages live in each library's Calibre, in a long-text custom column `voices`
  holding JSON, written through `calibredb set_custom` from the approved record, dry run first,
  like genres and collections. The uploader reads it into the catalogue, checked by a Zod schema
  in `packages/shared`; a book whose JSON fails the check shows no section, and the uploader
  names the book.
- **FR-050**: Both libraries render the section from the same markup (FR-039). The private
  library shows it only if its own Calibre has the column.
- **FR-051**: The About page MAY carry one statement for the whole site, that the books and the
  quoted voices are of their time and in their language. The owner writes it; until then the
  About page shows nothing in its place.

- **FR-052** (owner, 2026-12-08, after the live check found 351 of 441 public books showing a
  Gutenberg release year such as "Published 2004"): Each book's first-published year lives in a
  Calibre integer column `first_published`, written through `calibredb`, dry run first. The
  uploader reads it as the book's first year, so the book page reads "First published 1915 · This
  edition 2004", and In its time works out its gaps from it (FR-045).
- **FR-053**: Every first year names its source: the book's own title page or imprint first,
  then a matched Wikipedia article or Standard Ebooks' own data. No year is guessed. A book with
  no sourced year stays blank.
- **FR-054**: A book with an edition year but no first year shows "This edition 2004", not
  "Published 2004", when it has a public source edition (Standard Ebooks, Gutenberg, DocSouth).

- **FR-055** (owner, 2026-12-08): A passage in another language is quoted as written, in its own
  language, marked with its language tag so browsers offer to translate it and screen readers
  pronounce it. Longshelf never translates it. Sources are Black contemporaries only, for now.

### Success criteria (amendment 5)

- **SC-014**: All 29 approved books show In its time on the public library, with every passage
  and credit as approved.
- **SC-015**: A check over the record finds every passage sentence, after its listed fixes, in
  the source text it cites.
- **SC-016**: The book page with In its time passes the a11y matrix in light and dark, and its
  "more passages" line is a disclosure reachable and operable by keyboard.
- **SC-017**: No public book page says "Published" with a year after its writer's death.

### Not in this amendment

- More books. Finding and approving passages for the other titles is curation, done the same
  way, and needs no new code.
- DPLA, DocSouth summaries and the other About sources: they fill About this book, not this
  section.

### Settled (owner, 2026-12-08)

- The column is called `voices`.
- Each passage shows its kind (FR-045a).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A visitor browses and reads a book (Priority: P1)

Someone follows a link to the showcase. With no account and no sign-in, they see the collection,
open a book's page, read who wrote it and when, and start reading in the browser. They close the
tab and come back the next day on the same device; the book opens where they stopped.

**Why this priority**: Reading without a barrier is the whole point of a public library. With
only this story, the showcase is already useful.

**Independent Test**: In a private browser window with no cookies, open the showcase address,
browse to a book, read two chapters, close the window, reopen the same browser normally and
continue.

**Acceptance Scenarios**:

1. **Given** a visitor with no account, **When** they open the showcase address, **Then** they
   see the library with no sign-in step, cookie banner or prompt to register.
2. **Given** a visitor on a book's page, **When** they choose Read, **Then** the book opens in
   the reader and reads as it does on the private mirror.
3. **Given** a visitor read part of a book, **When** they return on the same device, **Then** it
   opens at their place, kept on that device only.
4. **Given** a visitor, **When** they search for an author or title, **Then** matching books
   show, as on the private mirror.

---

### User Story 2 - The owner adds and changes books (Priority: P1)

The owner keeps the showcase as its own Calibre library, in its own folder, apart from their
personal library. A fill command builds it from the first-release list: it downloads each book from
its source, makes EPUBs for DocSouth texts, and adds them with their source and licence. The owner
can open the showcase library in Calibre to correct anything by hand. They run the same upload
command they use for the private mirror, naming the showcase as the target. The change appears on
the public site.

**Why this priority**: Without a way to fill it, the showcase is empty. It shares P1 with
reading because neither is useful alone.

**Independent Test**: Add one book to the showcase's Calibre library, run the upload against the
showcase, open the public site and find the book. Then remove it in Calibre, upload again, and
confirm it is gone.

**Acceptance Scenarios**:

1. **Given** a showcase Calibre library, **When** the owner runs the upload for the showcase,
   **Then** books, covers and metadata appear on the public site, as they do on the mirror.
2. **Given** someone without the upload key, **When** they try to upload or change anything,
   **Then** they are refused, and nothing changes.
3. **Given** the owner has both the private mirror and the showcase set up, **When** they run an
   upload, **Then** it is always clear which one it goes to, and a private library never goes
   to the showcase by mistake.
4. **Given** an empty showcase folder and the first-release list, **When** the owner runs the
   fill command, **Then** the showcase library holds every listed book with its cover, source and
   licence, and the owner's personal library is not opened or changed.
5. **Given** a fill that was stopped part way, **When** the owner runs it again, **Then** it
   carries on, skipping books already in the library.
6. **Given** Calibre has the showcase library open, **When** the owner uploads to the private
   mirror, **Then** the personal library is uploaded, not the one Calibre has open.

---

### User Story 3 - A visitor learns what the collection is and how to reach the owner (Priority: P2)

A visitor wants to know why these books are together and whether they may share them. An About
page says what the collection is, the copyright rule it follows, where the books come from, and
how to ask for a book to be taken down.

**Why this priority**: The takedown contact is the mitigation DR-0011 relies on, and source
credit is a licence condition for DocSouth texts. It is needed before the site is public, but a
visitor can read without it.

**Independent Test**: From any page, reach the About page in one step, and find the collection
description, the copyright rule and a working contact.

**Acceptance Scenarios**:

1. **Given** any page, **When** the visitor opens About, **Then** they see what the collection is
   and that every book is public domain in the US. The footer's Takedown link opens the contact
   for takedown requests.
2. **Given** a book from a source that asks for credit, **When** the visitor opens its page,
   **Then** the source and its licence are named there.

---

### User Story 4 - The owner adds the year's newly public books (Priority: P3)

Each 1 January, books first published one year later than before enter the US public domain. The
owner gets a list of the candidates newly eligible for the collection, picks the ones to add, and
uploads them as usual.

**Why this priority**: It keeps the collection growing, but happens once a year and can be done
by hand at first.

**Independent Test**: Run the candidate check with the cutoff year set to 1931, and confirm it
lists only books first published in 1931 by the collection's authors, with none already in the
showcase.

**Acceptance Scenarios**:

1. **Given** the cutoff moves to a new year, **When** the owner runs the candidate check,
   **Then** they see the newly eligible books, with their sources, and nothing already added.
2. **Given** the list, **When** the owner adds chosen books to the showcase's Calibre library and
   uploads, **Then** they appear on the site like any other book.

---

### Edge Cases

- **The free allowance runs out for the day**: visitors see a calm page saying the library is
  resting until tomorrow, never an error page, and no charge is made.
- **A takedown request arrives**: the owner removes the book in Calibre and uploads; it is gone
  from the site and its file is no longer served. Visitors who downloaded it keep their copy.
- **A visitor goes offline**: as on the mirror, downloaded books still read, and the library
  opens from the last catalogue seen.
- **Someone links straight to a book file**: the file is served, since it is public domain, but
  nothing else about the deployment is exposed.
- **Heavy automated traffic** (scrapers, crawlers): reading pages keep working for people within
  the free allowance; bulk fetching does not create a cost.
- **A book is credited to two people** (narratives written down by an editor, per
  `african-descent.md`): both are shown, with the author first.
- **Same name, different person**: a book is only added after its author is confirmed, as in the
  research rules.
- **A source is down** (Gutenberg was down for maintenance on 2026-11-28): the fill skips those
  books, says so, and picks them up on the next run.
- **Calibre is open on the showcase library** while the fill runs: the fill waits or stops with a
  plain message, since Calibre must not be written to while the app has the library open.
- **The owner switches Calibre to the showcase** and forgets to switch back: uploads to the private
  mirror still use the personal library (FR-003), and the mirror refuses any other (FR-003a).

## Requirements *(mandatory)*

### Functional Requirements

**Separation from the private mirror**
- **FR-001**: The showcase MUST run as its own deployment, with its own data and file storage and
  its own upload key. Nothing from the private mirror (books, metadata, reading places, keys)
  MUST be reachable from it, and the reverse.
- **FR-002**: Both deployments MUST come from the same code. The differences MUST be settings
  of the deployment, not a fork, so a fix reaches both.
- **FR-003**: The upload command MUST name its target (for example `private` or `showcase`), and
  each target MUST name its own library folder, mirror address and upload key. A target MUST never
  fall back to whichever library Calibre last had open.
- **FR-003a**: Each mirror MUST remember the Calibre library it was first filled from (Calibre's
  library ID) and MUST refuse uploads from any other library, so even a wrong setting can't send the
  personal library to the public site, or the showcase into the private mirror.

**The showcase Calibre library** (owner, 2026-11-29)
- **FR-020**: The showcase MUST be its own Calibre library in its own folder. The showcase tools
  MUST NOT open, read or change the owner's personal library.
- **FR-021**: A fill command MUST build the showcase library from `docs/showcase/first-release.csv`:
  - Standard Ebooks: the book's own EPUB, with its cover and metadata;
  - Gutenberg: the EPUB from a Gutenberg mirror, following Gutenberg's rules for bulk downloads;
  - DocSouth: an EPUB made from its TEI/XML text, with the printer's errors corrected as DocSouth
    marks them, its illustrations, the photo of the original cover as the ebook cover, and the UNC
    credit at the back (spike, `docs/PLAN.md`, approved by the owner 2026-11-29).
- **FR-022**: The fill MUST go one book at a time with a pause between, skip books already in the
  library, and carry on where it stopped if interrupted. It MUST NOT overwrite a book the owner has
  edited in Calibre.
- **FR-023**: Each book MUST record its source, source link and licence in its Calibre metadata,
  so the book page can show them (FR-012) and the library can be rebuilt from the repo.
- **FR-024**: The fill MUST report what it added, skipped and could not fetch, with the reason, and
  leave nothing half-added.

**Public reading**
- **FR-004**: Anyone MUST be able to browse, search, open book pages and read, with no sign-in.
- **FR-005**: Uploading, changing and removing books MUST still need the upload key. Every write
  path MUST stay closed without it, even though reading is open.
- **FR-006**: Visitors MUST be able to download books for offline reading and save a copy of
  the file, as on the mirror.
- **FR-007**: The showcase MUST NOT ask visitors for an account, set tracking cookies, or collect
  any data about them beyond what the hosting keeps by default. The reading place stays on the
  visitor's device and is never sent. Basic visit counts are allowed for now (owner, 2026-12-14).
- **FR-008**: Features that belong to one reader MUST be off: reading-place sync, "further on"
  offers from other devices, and anything that shows the owner's own reading.

**AI**
- **FR-009**: AI features MUST be off entirely (owner, 2026-11-28). Search is the plain search of
  DR-0008. No visitor action MUST be able to create a cost.

**Collection and credit**
- **FR-010**: Only public-domain books MUST be listed or hosted, under DR-0011. There MUST be no
  links to buy in-copyright books.
- **FR-011**: A book MUST only be added where the person is its author, not editor, translator or
  contributor (owner, 2026-11-25).
- **FR-012**: Each book page MUST name its source edition (for example Standard Ebooks or
  DocSouth) and, where the source asks for it, its licence and credit.
- **FR-013**: An About page, reachable from every page, MUST describe the collection and state the
  US public-domain rule. A takedown page, linked from the footer, MUST give the takedown contact
  (owner, 2026-12-14; it was a section of About). Both the page and its link stay hidden until the
  contact is set.
- **FR-014**: The first release MUST hold as many books as possible (owner, 2026-11-28), both as a
  resource and to test what the platform can do:
  - every cleared book that is ready to read (Standard Ebooks, Gutenberg, DocSouth), with one
    edition per work, the best edition first;
  - the notable and important works in `docs/showcase/first-release.md`, including obscure ones,
    chosen from diaspora-curated sources;
  - books in other languages (French, Portuguese, Russian, Spanish), poetry, plays and
    multi-volume works, so the library and reader are tested on them.
- **FR-015**: A candidate check MUST list books that become eligible when the cutoff year moves
  on 1 January, leaving out books already in the showcase. The owner picks; nothing is added on
  its own.

**Cost and quality**
- **FR-016**: Before the site is public, a cost check MUST be recorded: the free allowances the
  showcase uses, the expected public traffic, and what happens at each limit.
- **FR-017**: When a free allowance is reached, the site MUST stop serving rather than run up a
  bill, and show visitors a calm message.
- **FR-018**: New screens and states (About, the resting page, source credit, the signed-out
  shell) MUST follow the approved calm design (spec 002) and the accessibility standard of
  earlier specs. Each is shown as a mock for the owner's approval before it is built.
- **FR-019**: An automated test MUST confirm, against a showcase build, that reading works with
  no sign-in and that every write path is refused without the upload key.

### Key Entities

- **Showcase deployment**: a second running copy of Longshelf with its own address, data, file
  storage and upload key, and its settings for public reading.
- **Showcase library**: a Calibre library in its own folder, separate from the owner's personal
  library, that the showcase mirrors. Calibre stays the source of truth. It can be rebuilt from the
  first-release list with the fill command.
- **Upload target**: a named pairing of one library folder, one mirror address and one upload key.
- **Library ID**: Calibre's own identifier for a library, which a mirror remembers so it accepts
  uploads from that library only.
- **Book source**: where a book's edition came from (Standard Ebooks, Gutenberg, DocSouth, and
  later others), with its licence and any credit it needs.
- **Cutoff year**: the latest first-publication year that counts as US public domain for
  sources without their own copyright check. It moves forward each 1 January.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor on a phone reaches the first page of a book in under 3 taps
  from the library, with no sign-in.
- **SC-002**: An automated probe finds 0 writable paths without the upload key, and 0 paths that
  return private-mirror data.
- **SC-003**: Running costs stay at £0 a month; the recorded cost check shows the expected
  traffic within the free allowances, and the limit behaviour is tested once.
- **SC-004**: The owner can add a book and see it live within 5 minutes, using only Calibre and
  the upload command.
- **SC-004a**: The fill command builds the full first release (451 books) unattended, and a second
  run adds nothing and changes nothing.
- **SC-004b**: In a test, uploading the personal library to the showcase target, and the showcase
  library to the private target, are both refused, with nothing changed on either mirror.
- **SC-005**: Every book page names its source, and every DocSouth book its CC BY credit: 100% in
  an automated check.
- **SC-006**: The About page and the takedown page are each reachable in 1 step from every page.
- **SC-007**: Pages meet the same accessibility checks as the private mirror, with 0 failures.

## Assumptions

- The showcase is the same app and upload command, deployed a second time. A separate deployment
  was chosen over a public mode on the private mirror, so a settings mistake can't expose the
  private library (`docs/PLAN.md`).
- The showcase library lives in its own folder on the owner's computer (for example
  `~/Calibre Showcase`). Calibre opens several libraries and switches between them from its library
  button. The owner switches back to the personal library before syncing the Kobo.
- The owner's personal library is pinned by path in the CLI config (done 2026-11-29). A real sync
  tool for the personal library is planned later (owner), outside this spec.
- Standard Ebooks and Gutenberg come as EPUBs; DocSouth texts are converted with Calibre's own
  converter, so nothing new is installed. HathiTrust and archive.org page scans need OCR, so they
  wait for a later spec.
- DocSouth texts follow the CC BY 4.0 licence in DocSouth's 2014 data readme, crediting the UNC
  University Library, over the older notice inside each file.
- The full first release is roughly 1 GB (ASSUMPTION, measured on the first fill).
- The subdomain and the showcase's public name are chosen with the mocks, by the owner.
- The takedown contact is a plain email address or form the owner chooses; no ticketing.
- Basic visit counts are on for now (owner, 2026-12-14): Cloudflare Web Analytics, which sets no
  cookies and records page addresses and load times. Nothing beyond that is collected.
- Hosting stays on the same provider and free plan as the mirror (DR-0010), so a hard stop at
  the limit is possible without a bill.

## Out of Scope

- In-copyright books and store links (ruled out 2026-11-25).
- Accounts, comments, ratings or reading lists for visitors.
- Syncing a visitor's place between their devices.
- OCR or EPUB-making for page scans.
- Collections beyond the first (the design should allow more, but none is built here).
- Changes to the private mirror, other than what both share. (Amendment 4 gives both libraries one writer page.)
- An OPDS catalogue, so reading apps can browse the public libraries. The owner wants it; it is
  considered again once this spec is done (owner, 2026-11-28).
