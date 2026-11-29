# Feature Specification: Public showcase library

**Feature Branch**: `007-public-showcase`

**Created**: 2026-11-28

**Status**: Draft (locked, then reopened by the owner 2026-11-29 for how the showcase Calibre library is kept apart)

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

The owner keeps the showcase as its own Calibre library on their computer. They add a book,
correct its metadata in Calibre, and run the same upload command they use for the private
mirror, pointed at the showcase. The change appears on the public site.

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

1. **Given** any page, **When** the visitor opens About, **Then** they see what the collection is,
   that every book is public domain in the US, and a contact for takedown requests.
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

## Requirements *(mandatory)*

### Functional Requirements

**Separation from the private mirror**
- **FR-001**: The showcase MUST run as its own deployment, with its own data and file storage and
  its own upload key. Nothing from the private mirror (books, metadata, reading places, keys)
  MUST be reachable from it, and the reverse.
- **FR-002**: Both deployments MUST come from the same code. The differences MUST be settings
  of the deployment, not a fork, so a fix reaches both.
- **FR-003**: The upload command MUST name its target clearly, and MUST refuse to upload a library
  to a target set up for a different library.

**Public reading**
- **FR-004**: Anyone MUST be able to browse, search, open book pages and read, with no sign-in.
- **FR-005**: Uploading, changing and removing books MUST still need the upload key. Every write
  path MUST stay closed without it, even though reading is open.
- **FR-006**: Visitors MUST be able to download books for offline reading and save a copy of
  the file, as on the mirror.
- **FR-007**: The showcase MUST NOT ask visitors for an account, set tracking cookies, or collect
  any data about them beyond what the hosting keeps by default. The reading place stays on the
  visitor's device and is never sent.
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
- **FR-013**: An About page, reachable from every page, MUST describe the collection, state the
  US public-domain rule, and give a takedown contact.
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
- **Showcase library**: the owner's Calibre library that the showcase mirrors. Calibre stays the
  source of truth.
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
- **SC-005**: Every book page names its source, and every DocSouth book its CC BY credit: 100% in
  an automated check.
- **SC-006**: The About page and its takedown contact are reachable in 1 step from every page.
- **SC-007**: Pages meet the same accessibility checks as the private mirror, with 0 failures.

## Assumptions

- The showcase is the same app and upload command, deployed a second time. A separate deployment
  was chosen over a public mode on the private mirror, so a settings mistake can't expose the
  private library (`docs/PLAN.md`).
- The showcase gets its own Calibre library on the owner's computer, which starts from the
  spec 003 test library and grows with the books the owner picks.
- Editions come ready to read: Standard Ebooks, Gutenberg and DocSouth. HathiTrust and
  archive.org page scans need OCR or a made EPUB, so they wait for a later spec.
- The subdomain and the showcase's public name are chosen with the mocks, by the owner.
- The takedown contact is a plain email address or form the owner chooses; no ticketing.
- Visitors are not tracked. If the owner wants visit counts later, it is a separate decision.
- Hosting stays on the same provider and free plan as the mirror (DR-0010), so a hard stop at
  the limit is possible without a bill.

## Out of Scope

- In-copyright books and store links (ruled out 2026-11-25).
- Accounts, comments, ratings or reading lists for visitors.
- Syncing a visitor's place between their devices.
- OCR or EPUB-making for page scans.
- Collections beyond the first (the design should allow more, but none is built here).
- Changes to the private mirror, other than what both share.
- An OPDS catalogue, so reading apps can browse the public libraries. The owner wants it; it is
  considered again once this spec is done (owner, 2026-11-28).
