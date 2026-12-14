# Feature Specification: Public OPDS catalogue

**Feature Branch**: `009-public-opds`

**Created**: 2026-11-29

**Status**: Locked (owner, 2026-12-09), after a review against what shipped since 2026-11-29: public libraries only, no sign-in, and the feed found through a footer link. Amendment 1 (owner, 2026-12-10): the footer link opens a short page about the feed, with no setup steps

**Input**: User description: "Spec 009 (drafted as 008, renumbered when author details merged as
007), public OPDS catalogue. Builds on spec 008 (public showcase, diaspora.longshelf.org, DR-0015).
An OPDS catalogue for public Longshelf libraries, so reading apps (KOReader, Moon+ Reader, Librera,
Thorium, Yomu) can browse, search and download books. Assume there could be several public libraries,
each its own deployment from the same code with its own catalogue; the feed must work for any of them
with no code change, only settings (name, description, address). No sign-in for public feeds. The
private library's OPDS is parked (owner, 2026-11-29); research kept in docs/PLAN.md OPDS spike; the
spec must not open any route on the private library. OPDS 1.2 Atom first, with search, navigation by
author, genre and collection, newest, covers, download links per format, pagination. Cached hard so
reading-app traffic stays inside the free allowance. Read-only. Not now: OPDS 2.0, OAuth, URL tokens,
kosync, private feed. Source credit must appear in each entry where required. A way for visitors to
find the feed address from the library's About page." Revised 2026-12-09 (owner): a footer link instead.

## Where we start

Spec 008 delivered a public library, `diaspora.longshelf.org` (live since 2026-12-08), that anyone can browse and read in a
browser. Spec 003 holds each library's catalogue: books, authors, covers and files.

What is missing: reading apps can't see any of it. People who read in KOReader on an e-reader, or
in Moon+ Reader on a phone, have to download each book in a browser and move it across by hand.

OPDS is the open standard reading apps use to browse a library and download from it. Research,
including the private-feed question that is now parked: `docs/PLAN.md`, OPDS spike, 2026-11-29.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A reader adds the library to their reading app and downloads a book (Priority: P1)

A reader with KOReader on their e-reader types the library's feed address into the app. With no
account and no password, they see the library's sections, open the newest books, pick one, and
download it. It opens on the device.

**Why this priority**: This is the whole point. With only this story, every public library is
available in the apps people already read in.

**Independent Test**: In KOReader, add the feed address of a test public library, browse to a book,
download its EPUB and open it.

**Acceptance Scenarios**:

1. **Given** a reading app and the feed address, **When** the reader adds it, **Then** the app
   shows the library's name and its sections, with no sign-in.
2. **Given** a book in the feed, **When** the reader opens it, **Then** they see its title,
   author, cover, summary and the formats they can download.
3. **Given** a format, **When** the reader downloads it, **Then** the app receives the same file
   the website offers, and it opens.
4. **Given** a book with a KEPUB as well as an EPUB, **When** the reader looks at it, **Then**
   both are offered, named so they can tell which is which.

---

### User Story 2 - A reader browses and searches the library in their app (Priority: P1)

A reader explores the library from their app as they would on the site: by author, by genre, by
collection, or by searching for a name or title.

**Why this priority**: A library of 441 books can't be read as one long list on an e-reader. It
shares P1 because without it, story 1 only works for the newest books.

**Independent Test**: In a reading app, find one book three ways: through its author, through its
genre or collection, and by searching for its title.

**Acceptance Scenarios**:

1. **Given** the feed, **When** the reader opens Authors, **Then** they see authors in order, each
   leading to that author's books.
2. **Given** the feed, **When** the reader opens Genres or Collections, **Then** they see the
   library's own genres and collections, each leading to its books.
3. **Given** a reading app with search, **When** the reader searches for a word, **Then** they see
   the matching books, as the site's search would find them.
4. **Given** a long list, **When** the reader reaches its end, **Then** they can go on to the next
   page, and each page loads quickly on an e-reader.

---

### User Story 3 - A visitor finds the feed (Priority: P2)

A visitor on the library's website wants to read in their own app. The footer, on every page,
has an "E-readers" link beside About and Privacy. It opens a short page about the feed: what it
lets you do (the whole library in KOReader, or any app that reads OPDS feeds, without visiting the
site), the feed address to copy, and a link out to KOReader. No setup steps (amendment 1, owner,
2026-12-10: a blurb and an external link; a raw feed link shows XML or a download in a browser).

**Why this priority**: Without it, only people who already know OPDS find the feed. It is small,
and the feed works without it.

**Independent Test**: From any page of the library, follow the footer's feed link, copy the
address the page shows, and paste it into a reading app.

**Acceptance Scenarios**:

1. **Given** any page of a public library, **When** the visitor follows the footer's "E-readers"
   link, **Then** a page explains the feed in a few lines, shows its address, and links to KOReader.
2. **Given** that page, **When** the visitor copies the address, **Then** it is the feed's address.
3. **Given** the private library, **When** anyone looks at its footer, **Then** there is no feed
   link, and the page answers "not found".

---

### User Story 4 - The owner runs a second public library (Priority: P3)

The owner sets up another public library, its own deployment from the same code with its own
books. Its feed works at once, with its own name and description, from settings alone.

**Why this priority**: There's only one public library today. This story makes sure nothing in the
feed is tied to it, so a second one costs no new code.

**Independent Test**: Run two test public libraries with different names and books. Each feed shows
its own name, description and books, and neither shows the other's.

**Acceptance Scenarios**:

1. **Given** a new public library with its name, description and address set, **When** a reading
   app opens its feed, **Then** it shows that library's name, description and books only.

---

### Edge Cases

- **The private library:** it serves no feed at all. Every feed address on the private library
  returns "not found", and nothing about it changes (owner, 2026-11-29: the private feed is parked).
- **A book with no cover:** the entry has no cover link, and the app shows its own placeholder.
- **A book with no readable format** (only a PDF, for example): it's listed with the formats it has.
  If it has no file at all, it's left out of the feed.
- **A book is taken down** (spec 008): it leaves the feed at the next update, and its file link stops
  working, the same as on the site.
- **A search with no results:** an empty list, which apps show as "nothing found". It's never an
  error.
- **The free allowance runs out for the day** (spec 008): the feed answers with a short "resting
  until tomorrow" response that apps can show, never a bill.
- **An app asks for a page past the end:** an empty page, not an error.
- **Heavy use by apps or crawlers:** answers come from the cache, so they cost little; the feed
  can't be made to do expensive work on demand.
- **Names in other scripts** (Russian, Portuguese accents): shown correctly in apps.

## Requirements *(mandatory)*

### Functional Requirements

**The feed**
- **FR-001**: Each public library MUST serve an OPDS 1.2 catalogue, readable by KOReader, Moon+
  Reader, Librera and Thorium, at a fixed address under the library's own address.
- **FR-002**: The feed MUST need no sign-in, account or key, and MUST set no cookies.
- **FR-003**: The feed MUST be read-only. Nothing in it can change the library.
- **FR-004**: The start of the feed MUST offer: newest books, authors, genres, collections, and
  search. Sections the library has none of (for example, no collections yet) MUST be left out.
- **FR-005**: Every list of books MUST be split into pages of a size an e-reader loads quickly, with
  links to the next and previous page.
- **FR-006**: Search MUST find the same books the site's plain search finds (DR-0008), and MUST be
  usable by reading apps' own search boxes.

**Each book**
- **FR-007**: Each book entry MUST give its title, author or authors (author first, per spec 008),
  language (from Calibre, as the site shows it), first year where known (spec 008 FR-052 to FR-054, with its edition year beside it), summary, cover and thumbnail where there is one, and
  its genres.
- **FR-008**: Each book entry MUST link to every stored format (EPUB, KEPUB and others), each with its
  type and size, and the files MUST be the same ones the site serves.
- **FR-009**: Each book entry MUST name its source edition and, where the source asks for it, its
  licence and credit (spec 008 FR-012). For example, DocSouth books credit the UNC University Library
  under CC BY 4.0.

**Several public libraries**
- **FR-010**: The feed's name, description and address MUST come from the library's settings, so a
  second public library needs no code change.
- **FR-011**: Each feed MUST hold only its own library's books.

**The private library**
- **FR-012**: The private library MUST NOT serve a feed. No new route on it MUST be reachable with or
  without signing in, and its sign-in rules MUST stay exactly as they are.

**Cost and quality**
- **FR-013**: Feed answers MUST be cached, and refreshed when the library changes, so traffic from
  reading apps stays within the free allowances recorded in spec 008's cost check. The cost check
  MUST be updated to include the feed before it goes public.
- **FR-014**: When an allowance runs out, the feed MUST stop answering with a short, plain message
  rather than run up a bill (spec 008 FR-017).
- **FR-015**: The footer of each public library (`SiteFooter.svelte`) MUST carry an "E-readers" link
  in its row of links, opening a page about the feed (amendment 1; the link was
  "OPDS feed" until amendment 2, owner 2026-12-14, and the page's second heading now names the
  feed): a short blurb on what the feed
  lets you do, the feed's full address as selectable text, and a link out to KOReader. No setup
  steps or screenshots. The private library has neither the link nor the page. A mock of the page
  and footer is shown to the owner before it's built.
- **FR-016**: An automated test MUST check the feed against the OPDS 1.2 rules, open a book and
  download a file through it, and confirm the private library has no feed.

### Key Entities

- **Feed**: a public library's catalogue as reading apps see it: its name, description, sections
  and pages of book entries.
- **Book entry**: one book in the feed, with its details, cover, credit and download links.
- **Section**: a way into the books: newest, an author, a genre, a collection, or a search.
- **Library settings**: the name, description and address that make one public library's feed its
  own.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A reader can add the feed to KOReader and download a chosen book in under 2 minutes,
  starting from the feed address.
- **SC-002**: The feed works, with browsing, search and download, in KOReader, Moon+ Reader and
  Thorium (checked by hand once, and recorded).
- **SC-003**: Every page of the feed passes an OPDS 1.2 validity check in the automated tests.
- **SC-004**: On an e-reader over home wifi, each feed page opens in under 3 seconds.
- **SC-005**: Two test public libraries each show only their own name and books.
- **SC-006**: An automated probe finds no feed and no new route on the private library.
- **SC-007**: Running costs stay at £0 a month with the feed included, per the updated cost check.

## Assumptions

- OPDS 1.2 (Atom) first, because it's what every common reading app supports. No source confirms
  OPDS 2.0 in KOReader (research, `docs/PLAN.md`). 2.0 can be added later beside it.
- Each public library is its own deployment (spec 008 FR-001), so "several libraries" means the same
  code with different settings, not one deployment serving many.
- Genres and collections come from the library's Calibre data, as on the site.
- Existing OPDS servers were assessed (Calibre's content server, Calibre-Web, Kavita); none runs where
  Longshelf runs, so the feed is built from the catalogue each library already holds, with those as
  references (constitution V; `docs/PLAN.md`).
- The stock Kobo software has no OPDS support; Kobo owners use KOReader for this.
- Reading progress sync for KOReader (kosync) belongs with spec 005, not here.

## Out of Scope

- A feed for the private library, and any sign-in for feeds (parked 2026-11-29; research kept).
- OPDS 2.0, OAuth, and keys in feed addresses.
- Reading progress sync between apps and Longshelf.
- Lending, holds or anything that writes back.
