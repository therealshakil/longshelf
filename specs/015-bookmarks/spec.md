# Feature Specification: Saved bookmarks

**Feature Branch**: `015-bookmarks`

**Created**: 2026-12-13

**Status**: Draft, awaiting owner review and lock.

**Input**: Owner, 2026-12-13: "research bookmark implementation, how can bookmarks be synched between calibre / kobo (or readers in general) / web", then "lgtm, continue in a new wt".

Reference design: [`design-mocks/reader-progress.html`](../../design-mocks/reader-progress.html) (frames 5, 7 and 10).
Research: [research.md](./research.md).

**Words used here**: **page**, **location** and **place number** mean what they do in [spec 013](../013-reader-progress/spec.md).
A **bookmark** is a single saved spot in a book.
An **excerpt** is the first line of words at that spot, captured automatically so the reader can tell bookmarks apart without typing anything.

## Where we start

Today the Bookmark button in the reader's top bar only toggles local state in memory and is forgotten on reload (deferred from [spec 013](../013-reader-progress/spec.md)).
Contents lists chapters only, with no Bookmarks section.

This spec ships Layer 0 (web saved bookmarks across both libraries, synced across devices on the private library),
on an annotation model designed so highlights, notes, and future Calibre, Kobo and KOReader sync (Layers 1 and 2 in [research.md](./research.md)) drop into the same store without a schema rewrite.

## User Scenarios & Testing

### User Story 1 - Save and remove a bookmark on a page (Priority: P1)

The reader taps the Bookmark button in the top bar while reading.
The button fills in ink immediately, with no dialog or prompt.
When they close and reopen the book, or reload offline, the bookmark is still there.
Tapping the button again on a bookmarked screen removes it.

**Why this priority**: This makes the existing button real and useful on its own.

**Independent Test**: Open a book, turn to a page, tap Bookmark, reload the page, confirm the button stays filled; tap again, reload, confirm it stays unfilled.

**Acceptance Scenarios**:

1. **Given** a page with no bookmark, **When** the reader taps Bookmark, **Then** a bookmark is saved for that spot, the button fills in ink (`aria-pressed="true"`), and no modal or prompt opens.
2. **Given** a page that has a saved bookmark, **When** the reader reloads or reopens the book (online or offline), **Then** the Bookmark button shows filled when that spot is on screen.
3. **Given** a page with a saved bookmark, **When** the reader taps Bookmark again, **Then** the bookmark is removed and the button returns to its unfilled state.
4. **Given** a reader changes text size or screen width, **When** they return to the bookmarked sentence, **Then** the Bookmark button still shows filled on the screen containing that sentence.

### User Story 2 - See and jump to bookmarks in Contents (Priority: P1)

The reader opens Contents to find a passage they marked earlier.
A Bookmarks section sits above Chapters, showing each bookmark in book order with its chapter name, opening words, and place number.
Tapping one closes Contents and opens that exact spot, while keeping Back pointed to where they were reading.

**Why this priority**: Saving a bookmark has no value if the reader cannot find and return to it.

**Independent Test**: Save two bookmarks in different chapters, open Contents, confirm both appear in order above Chapters, tap the earlier one, confirm the book opens at those words and Back returns to the reading place.

**Acceptance Scenarios**:

1. **Given** a book with no bookmarks, **When** the reader opens Contents, **Then** no Bookmarks section or empty placeholder appears; Contents looks as it does today.
2. **Given** a book with two bookmarks, **When** the reader opens Contents, **Then** a Bookmarks heading appears above Chapters, listing both bookmarks in reading order from start of book to end.
3. **Given** a bookmark row in Contents, **When** the reader looks at it, **Then** it shows the chapter name (when known), a short opening excerpt of the bookmarked text, and the page or location number.
4. **Given** the reader taps a bookmark in Contents, **Then** Contents closes, the book opens at that spot, and Back leads to where the reader was before jumping (following [spec 014](../014-reader-scrub/spec.md) FR-010).
5. **Given** a book whose Contents panel shows bookmarks, **When** the reader activates the remove control on a bookmark row, **Then** that bookmark is removed immediately without closing Contents.

### User Story 3 - Sync bookmarks across devices on the private library (Priority: P1)

The owner bookmarks a passage on their phone while offline on a train.
Later, back online, they open the same book on their laptop and see the bookmark in Contents.
When they remove it on the laptop, it disappears from the phone on the next sync rather than coming back.

**Why this priority**: Matches Product Principle 4 and 5: never lose a reader's place, same behaviour on every device.

**Independent Test**: Create bookmark A on device 1 offline and bookmark B on device 2 online; bring device 1 online; confirm both devices end up with A and B. Delete A on device 2; sync device 1; confirm A is gone on both.

**Acceptance Scenarios**:

1. **Given** the private library online, **When** the owner adds or removes a bookmark, **Then** it syncs to the mirror without blocking reading.
2. **Given** the private library offline, **When** the owner adds or removes bookmarks, **Then** changes persist locally and sync automatically when the connection returns, on app start, or when the tab hides.
3. **Given** two devices each add a different bookmark to the same book while offline, **When** both sync, **Then** both bookmarks survive; neither overwrites the other.
4. **Given** a bookmark is deleted on one device, **When** another device syncs, **Then** the deletion wins (by timestamp tombstone) and the bookmark does not reappear.
5. **Given** browser storage is cleared on a private-library device, **When** the owner signs in and opens a book, **Then** their bookmarks restore from the mirror.

### User Story 4 - Local bookmarks on the public library (Priority: P2)

A visitor on `diaspora.longshelf.org` bookmarks a poem or passage.
It stays in their browser across visits, with no sign-in, no cookies and no network requests.

**Why this priority**: Public visitors come first in [PRODUCT.md](../../PRODUCT.md); the Bookmark button already appears in the public reader and should work cleanly without tracking.

**Independent Test**: Open a book in public mode, save a bookmark, reload, confirm it stays in Contents and zero bookmark API requests are made.

**Acceptance Scenarios**:

1. **Given** a public library deployment, **When** a visitor adds or removes a bookmark, **Then** it is stored in browser storage only and no network sync request is sent.
2. **Given** a public library deployment, **When** any client calls the bookmark sync endpoint, **Then** the server responds 404, matching reading progress behaviour.

### Edge Cases

- **Multiple bookmarks on one screen:** if resizing text brings two bookmarks onto the same visible screen, tapping the top-bar Bookmark button removes the earliest bookmark on screen (or opens Contents — see Open Questions).
- **File replaced in Calibre (`file_sha256` mismatch):** exact structural locator does not apply to the new file; jumping to the bookmark falls back to chapter `href` + matching the saved text `quote`, then `href` + chapter `fraction`, then book `percent`.
- **Book with no chapters:** Contents still renders the Bookmarks section when bookmarks exist, showing the opening excerpt and place number without a chapter name.
- **Scroll mode:** tapping Bookmark saves the spot at the top of the visible viewport; jumping scrolls to that spot.
- **Print pages vs locations:** Contents displays each bookmark's print page number if the book has a print page list, or its location number otherwise, matching spec 013.
- **Session expired on private library:** a 3xx/403 from the sync endpoint keeps changes pending locally and surfaces the existing "Sign in again" header notice, never discarding local bookmarks.
- **Clock skew:** client timestamps ahead of server time are clamped to server time, matching spec 004 progress sync.

## Requirements

### Functional Requirements

**Saving and showing bookmarks**

- **FR-001**: Tapping the Bookmark button in the reader top bar MUST toggle a bookmark for the current visible screen with one tap and no confirmation modal.
- **FR-002**: The pressed Bookmark button and Contents bookmark rows MUST use ink and grey, with no oxblood and no animation (continuing spec 013 FR-009).
- **FR-003**: Each saved bookmark MUST record a client-generated stable ID (UUID), book ID, kind (`bookmark`), exact locator paired with the open file hash, chapter href and label, chapter fraction, book percent, an opening text excerpt (60 to 120 characters when readable), source (`web`), creation timestamp, update timestamp, and nullable deletion timestamp.
- **FR-004**: Contents MUST display a `Bookmarks` section above `Chapters` whenever the book has at least one active bookmark, ordered by position in the book. When a book has no active bookmarks, the section MUST NOT appear.
- **FR-005**: Selecting a bookmark in Contents MUST close Contents, open that exact spot (using the fallback order in Edge Cases if the file changed), and record Back per spec 014 FR-010.
- **FR-006**: Each bookmark row in Contents MUST provide a keyboard-accessible way to remove that bookmark directly without leaving Contents.

**Storage and sync**

- **FR-007**: Bookmarks MUST persist locally in browser storage immediately on add or remove on both private and public libraries, so offline reading always works.
- **FR-008**: On the private library, bookmarks MUST sync through a unified annotations store and API (`kind` field supporting `bookmark` now and `highlight` / `note` later) plus nullable fields for `note`, `color`, `source_ref` and `native_location`, so future highlights and Calibre/Kobo/KOReader adapters require no breaking schema change.
- **FR-009**: Sync MUST merge per bookmark ID using last-write-wins on `updated_at`, preserving deletions via `deleted_at` tombstones so offline creates and deletes across devices never silently resurrect or erase unrelated bookmarks.
- **FR-010**: On a public library deployment, network sync MUST be disabled on the client and bookmark sync endpoints MUST return 404.
- **FR-011**: Bookmark sync on the private library MUST fail closed behind the existing authentication check and MUST NOT add a new runtime dependency.

**Accessibility**

- **FR-012**: The Bookmark button MUST expose its state via `aria-pressed` and a clear accessible label ("Bookmark this page" / "Remove bookmark").
- **FR-013**: All new controls in Contents MUST have at least 24px touch targets, a visible 3px focus ring, and zero WCAG 2.2 AA violations across Paper, dark and Night themes.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Adding or removing a bookmark reflects in the UI in under 100 ms and survives a full offline reload in Chromium and WebKit.
- **SC-002**: Two devices creating and deleting bookmarks offline converge to the exact same bookmark set after syncing, with zero lost creates and zero resurrected deletes.
- **SC-003**: Jumping to a bookmark after changing font size or screen width lands on the screen containing the saved excerpt in 10 of 10 places tested across at least two books.
- **SC-004**: Jumping to a bookmark when `file_sha256` differs falls back cleanly via chapter and excerpt without error.
- **SC-005**: Public mode sends zero bookmark network requests and returns 404 if the endpoint is requested directly.
- **SC-006**: Zero automated axe accessibility violations in Paper, dark and Night themes at 360px and 1280px widths with Contents open and bookmarks listed.

## Constitution Check

- **Principle I (Calm & Low-Load):** One-tap save with no modal, no animation, ink-only quiet states, reversible removal, Back preserved on jump.
- **Principle II (Outcomes Over Ceremony):** Ships real persistent, synced bookmarks on web now while keeping the data contract ready for later device sync.
- **Principle IV (What, Not How):** Requirements state behaviour, locator fallback and merge semantics, not storage libraries or frameworks.
- **Principle V (Adopt Before Building):** Reuses the existing reader engine, place numbering, offline outbox pattern and D1/Worker stack; existing external protocols (Calibre, Kobo, KOReader, Readium) were assessed in [research.md](./research.md).
- **Principle VII (Challenger Before Locking):** Optional calm council before locking if the owner wants to stress-test the unified table vs bookmark-only table or Contents remove affordance.
- **Principle VIII (Cite or Mark Assumption):** Cross-reader formats and limits are sourced in [research.md](./research.md); unverified Calibre/Kobo behaviours remain explicitly gated on manual spikes in R7.
- **Principle IX (Economy):** Zero new dependencies, zero added Cloudflare cost (fits existing D1 free tier).
- **Principle X (Solo-Operable):** Plain SQL migration, standard unit and Playwright tests.
- **Principle XI (Honest by Construction):** Zero tracking or network calls in public mode; minimal data on private mode.

## Out of Scope

- **Highlights and text notes UI** (the underlying table supports `kind`, `note` and `color`, but selection highlighting and note editing are their own future spec).
- **Calibre viewer CLI sync** (Layer 1: reading `metadata.db` `annotations` and writing via `calibredb annotations`, paired with spec 005 after the manual Calibre spike).
- **Kobo Nickel and KOReader USB sync** (Layer 2: `.kobo/KoboReader.sqlite` and `.sdr/metadata.epub.lua` adapters, after confirming KEPUB parity in the spec 005 spike).
- **Readium `.annotation` file import/export** (optional later interchange feature).
- **Kobo wireless sync proxy, Kindle write-back, Apple Books and Moon+ bridges** (rejected in [research.md](./research.md) R4/R6).

## Open Questions (to settle before locking)

1. **Bookmark rows in Contents:** [reader-progress.html](../../design-mocks/reader-progress.html) shows chapter name and place number only (`Chapter XL   412`).
   Do you want a quiet single-line opening excerpt underneath (helpful when you have two bookmarks in one chapter), or keep it to chapter + number only?
2. **Removing a bookmark from Contents:** include a subtle remove (`×`) button on each row in Contents, or remove only via the top-bar Bookmark button on the page itself?
3. **Optional custom label:** save silently with zero prompt and no rename UI for now, or allow renaming a bookmark inside Contents?
