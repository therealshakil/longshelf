# Feature Specification: A library people can find

**Feature Branch**: `016-crawlable`

**Created**: 2026-12-14

**Status**: Locked 2026-12-14 (owner), with every book page listed, not only those with a description

**Input**: Owner, 2026-12-14: "now make diaspora lib crawlable, etc. suggest an approach via council",
then "yes" to a spec from the council's approach, with the 35 books by writers who died in 1956 or
later included. On locking: "sounds good, but I want book pages indexed too".

Research and council: [spec 008 research, R14](../008-public-showcase/research.md).

**Words used here**: a **crawler** is a program that reads pages for a search engine, a link preview or
an AI service. **Listed** means a page may appear in search results. A **period passage** is a quote
about a book from its own time (spec 008, amendment 5).

## Where we start

`diaspora.longshelf.org` is closed to search engines on purpose (spec 008 R10). Opening it takes more
than removing the block:

- Pages are built in the visitor's browser, so a crawler that doesn't run scripts gets the same empty
  page at every address, with no title and no text. A link shared in a chat has no preview.
- An address that doesn't exist answers as if it did.
- A writer's address uses Calibre's own number, which changes if writers are merged or re-added.
- There's no list of pages for a crawler to start from.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Someone searches for a writer and finds their page (Priority: P1)

A person searches for a writer on their phone. The library's page about that writer is in the results,
with the writer's name and a true line about them. They open it and see who the writer was and the
books they can read now.

**Why this priority**: Writer pages are what this library has that its sources don't. This is the
reason to open it.

**Independent Test**: Read a writer's page with scripts switched off. The name, dates, life and book
list are there, and each book links to its page.

**Acceptance Scenarios**:

1. **Given** a writer's page, **When** it's read without running scripts, **Then** it holds the
   writer's name, dates, biography with its credit, and links to their books here.
2. **Given** two different pages, **When** their titles and summaries are compared, **Then** each is
   its own and says what that page is.
3. **Given** a visitor with scripts on, **When** a page opens, **Then** it looks and works as it does
   today, with no flash of different content.

---

### User Story 2 - Someone shares a book and the link shows what it is (Priority: P1)

A reader sends a book's link to a friend. The chat shows the title, the writer and the cover, so the
friend knows what it is before opening it.

**Why this priority**: It helps every shared link from the first day, whatever search engines do.

**Independent Test**: Paste a book's link and a writer's link into two common chat apps and look at
the previews.

**Acceptance Scenarios**:

1. **Given** a book with a cover, **When** its link is shared, **Then** the preview shows its title,
   writer and cover.
2. **Given** a book with no cover, **When** its link is shared, **Then** the preview shows its title
   and writer, and no broken picture.

---

### User Story 3 - Links keep working (Priority: P1)

Someone saved or shared a writer's link last month. The owner has since tidied that writer's record in
Calibre. The link still opens the right writer.

**Why this priority**: Once addresses are in search results and other people's pages, changing them is
costly. It has to be settled before the library opens.

**Independent Test**: Open an old numbered address and arrive at the named one. Merge a writer in a
test library, upload, and open the named address again.

**Acceptance Scenarios**:

1. **Given** today's numbered writer address, **When** it's opened, **Then** the visitor arrives at
   the same writer's named address.
2. **Given** a writer whose Calibre number has changed, **When** their named address is opened,
   **Then** it shows the same writer.
3. **Given** an address for a book, writer or shelf that isn't here, **When** it's opened, **Then** the
   visitor sees the "not found" page and a crawler is told the page doesn't exist.

---

### User Story 4 - The owner opens the library, and can close it again (Priority: P2)

The owner checks that the pages are ready, then opens the library with one setting. If something is
wrong, the same setting closes it.

**Why this priority**: It comes last by design, and depends on the stories above.

**Independent Test**: Switch the setting on and off on a test deployment and read what crawlers are
told each time.

**Acceptance Scenarios**:

1. **Given** the setting is off or missing, **When** a crawler asks, **Then** every page says not to
   list it, as today.
2. **Given** the setting is on, **When** a crawler asks, **Then** it finds the list of pages and may
   list the open ones only.
3. **Given** the private library, **When** the setting is on by mistake, **Then** it stays closed.

### Edge Cases

- **Two writers with the same name**: each gets their own address, and it doesn't change when the
  other is added. No two writers share one today.
- **A writer is renamed in Calibre**: the old named address leads to the new one.
- **A book gains a description**: its page and summary show it after the next upload, with nothing else
  to do.
- **A book is taken down**: its page stops existing and leaves the list of pages with the upload that
  removes it.
- **A book with two writers**: the page and the preview name both.
- **The daily limit is reached**: the site stops until it resets, as today (spec 008 FR-017).
- **A crawler ignores what it's asked**: the closed areas hold only what a visitor can already open, so
  nothing private is exposed.

## Requirements *(mandatory)*

### Functional Requirements

**Addresses**

- **FR-001**: Each writer MUST have an address made from their name, and it MUST stay the same when
  Calibre's number for them changes.
- **FR-002**: Old numbered writer addresses MUST lead to the named ones, and so MUST a named address
  whose writer has been renamed.
- **FR-003**: An address for a book, writer or shelf that isn't in the library MUST be answered as not
  found, for visitors and crawlers alike.
- **FR-004**: Each page MUST name one address as its own, so the same page reached two ways counts once.

**What each page says**

- **FR-005**: Home, About, the takedown page, the e-reader page and every book, writer, genre and
  collection page MUST carry its title, its main text and its links without running scripts.
- **FR-006**: Visitors and crawlers MUST be given the same page. No page may be made for crawlers only.
- **FR-007**: The text MUST come from what the library already holds, with the credits it already shows
  (spec 008 FR-012). Nothing is generated to fill a gap.
- **FR-008**: Each page MUST have its own title and a one or two sentence summary made from its facts.
- **FR-009**: Shared links MUST show a title, the summary and, for books with a cover and writers with a
  portrait, that picture.
- **FR-010**: Pages MUST look and work as they do now once loaded. This spec changes no design.

**What is listed**

- **FR-011**: When the library is open, these MUST be listed: home, About, takedown, e-readers, writers,
  genres, collections and every book (441 today).
- **FR-012**: A book with no description or period passage (250 today) MUST be listed like any other
  (owner, 2026-12-14; the council had advised leaving these out). Its page MUST say what the library
  does know: title, writers, first year, language, genres, collections and source.
- **FR-013**: The reader, book files, the OPDS feed, search results, Settings and the design pages MUST
  stay out of search results.
- **FR-014**: Books by writers who died in 1956 or later MUST follow the same rules as any other book
  (owner, 2026-12-14). They're free in the US and may still be protected in other countries; DR-0011
  accepts that risk, and this spec raises it.
- **FR-015**: The library MUST publish a list of its listed pages, and only those, up to date after each
  upload without a deploy.
- **FR-016**: AI crawlers MUST be asked to allow search and answers but not training. This is a request
  that some will ignore, and nothing may depend on it.

**Opening and closing**

- **FR-017**: One setting MUST open the library, off unless set, and turning it off MUST restore today's
  answer on every page.
- **FR-018**: The private library MUST stay closed whatever the setting says (spec 003 FR-018 still
  holds there). So MUST test and preview deployments.
- **FR-019**: The setting MUST NOT be turned on until FR-001 to FR-013 pass on the live site while it's
  still closed.

**Cost and upkeep**

- **FR-020**: Every page MUST stay inside the free plan's limits for a single request, measured on the
  live site before the rest is built.
- **FR-021**: This MUST NOT need a new dependency, a step after each upload, or an account the owner has
  to check.

### Key Entities

- **Writer address**: a name in address form that belongs to one writer, with any earlier addresses that
  lead to it.
- **Listed page**: a page that may appear in search results, with its address and the date it changed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Read without scripts, 100% of listed pages have their own title, summary and main text.
- **SC-002**: 100% of today's 122 numbered writer addresses lead to the right writer.
- **SC-003**: 20 made-up addresses, across books, writers and shelves, are all answered as not found.
- **SC-004**: The list of pages holds every listed page and nothing else, checked against the library.
- **SC-005**: A book link and a writer link each show the right preview in two common chat apps.
- **SC-006**: An automated probe finds the private library fully closed, with the setting off and on.
- **SC-007**: Running costs stay at £0 a month, and one full crawl of the listed pages uses under 2% of
  the daily allowance.
- **SC-008**: Zero automated accessibility violations on each kind of page, with scripts on and off.
- **SC-009**: Within eight weeks of opening, at least half of the writer pages are listed by one large
  search engine. This depends on others, so missing it means a second look, not a fault.

## Assumptions

- Search engines decide for themselves what to list and when. Opening the library allows it and doesn't
  promise it.
- Closing it again is immediate on the site, but pages already listed can take weeks to drop out.
- Writer names in Calibre are the source for addresses, so they're worth checking first. One is wrong
  today: "William" is William Craft, beside Ellen Craft.
- The owner may want to register the site with a search engine's own tool to see what's listed. That's
  optional and nothing here needs it.
- A crawler that runs scripts also downloads the catalogue and covers, which counts towards the daily
  allowance. The figure in SC-007 covers the pages themselves; the plan measures the rest.

## Out of Scope

- Extra markup that describes books to search engines. The council left it out; it can be added later.
- Writing or generating descriptions for the 250 books without one.
- Listing the text of the books. Their sources already do.
- Blocking visitors by country, and blocking AI crawlers outright.
- Any change to the private library.

## Constitution Check

1. **Serves:** II (outcomes: people find and share the books), X (one person can run it), XI (the same
   page for everyone, nothing generated).
2. **Violates:** none. The copyright risk in FR-014 is the owner's recorded choice (DR-0011).
3. **Subtracts:** no dependency, no new screens, no markup without a shown need.
4. **Calm:** nothing to watch and nothing to do after an upload; one setting to undo it.
