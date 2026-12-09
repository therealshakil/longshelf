# Feature Specification: Rich search autocomplete

**Feature Branch**: `012-search-autocomplete`

**Created**: 2026-12-09

**Status**: Locked (owner approved `design-mocks/search-autocomplete.html` and locked spec, 2026-12-09)

**Input**: Owner, 2026-12-09:
"new worktree for designing, speccing, implementing serch autocomplete. I want it to be rich. use impeccable design"

Owner answers (2026-12-09):
- Wide anchored popover on desktop, full-screen search sheet on phones.
- Rich suggestions for **Writers** (portrait or initials plate, dates, book count; opens the writer's page directly) and **Books** (small cover or cover stand-in, title, author, year, non-English language, reading progress, offline status; opens the book page directly).
- Stay quiet until 2 characters are typed.

Design preview: `design-mocks/search-autocomplete.html`.

## Where we start

The header search field submits a form to the full search results page (`/search?q=…`).
Nothing responds as a reader types, so reaching a known writer or book always takes a full page submit and a second click.
On Longshelf Diaspora (441 books, 122 writers in 9 languages) and on the private library (about 700 books, often read offline), readers frequently know part of a title or a writer's name and want to land directly on that book or writer without leaving their place first.

## User Scenarios & Testing

### User Story 1 - Jump straight to a writer or book on desktop (Priority: P1)

A reader on a laptop or tablet types at least two characters in the header search field.
A wide raised panel opens beneath the search field with matching writers and books, each showing enough visual and bibliographic detail to recognise the right entry immediately.
Selecting a writer opens that writer's page; selecting a book opens that book's page.

**Why this priority**: Direct navigation from the header is the core value on both the public and private libraries.

**Independent Test**: Open any page with the header on a wide viewport, type two or more characters that match both a writer and a book, verify both groups appear with portraits/covers and metadata, and activate one entry to confirm it navigates directly to that writer or book page.

**Acceptance Scenarios**:

1. **Given** the reader is on any library page at desktop width, **When** they focus the search field or type one character, **Then** no suggestion panel opens.
2. **Given** the reader types two or more characters matching writers and books (including accent-insensitive or typo-tolerant matches), **When** suggestions appear, **Then** up to 3 matching writers appear first (with portrait or initials stand-in, life dates when known, and book count) followed by up to 5 matching books (with small cover or leather binding initial, title, author, year, and language when not English).
3. **Given** the suggestion panel is open, **When** the reader selects a writer, **Then** the app opens that writer's page directly and closes the panel.
4. **Given** the suggestion panel is open, **When** the reader selects a book, **Then** the app opens that book's page directly and closes the panel.
5. **Given** the suggestion panel is open with matches, **When** the reader presses Enter without highlighting a suggestion (or activates the footer row "See all N results for …"), **Then** the app opens the full search results page for that query.

### User Story 2 - Full-screen search sheet on phones (Priority: P1)

A reader on a phone taps the header search field.
A full-screen search sheet opens with the search field and a plain Cancel action pinned at the top, leaving the full height below clear above the on-screen keyboard.
It stays blank and quiet until two characters are typed, then displays the same writers, books, and full-results link in a phone-comfortable layout.

**Why this priority**: Public library visitors often arrive on phones (`PRODUCT.md`), and a narrow dropdown beneath the header gets crushed by an on-screen keyboard.

**Independent Test**: Open the app at 390 px width, tap the search field, confirm the full-screen sheet opens blank, type two characters, confirm writers and books scroll comfortably with touch targets of at least 44 px, and tap Cancel to close and return focus cleanly.

**Acceptance Scenarios**:

1. **Given** a phone viewport (at or below 40 rem), **When** the reader taps the header search field, **Then** a full-screen search sheet opens with focus in its search input and a visible Cancel button beside it.
2. **Given** the phone sheet is open with fewer than two characters entered, **When** the reader looks at the area below the top bar, **Then** it stays empty and quiet with no unsolicited suggestions or prompts.
3. **Given** the phone sheet shows book suggestions, **When** a book carries reading progress or offline status, **Then** that status wraps cleanly onto its own line beneath the author and year so titles keep full horizontal width without truncation clutter.
4. **Given** the phone sheet is open, **When** the reader taps Cancel or presses Escape, **Then** the sheet closes and returns to the page underneath.

### User Story 3 - Reading progress and offline clarity inside suggestions (Priority: P1)

When offline, autocomplete still works from the local catalogue with zero network calls.
Books not stored on the device remain in their normal order, with their cover stepped back and a plain "Needs a connection" label, while downloaded books show "On this device".
Where a book has reading progress, in-progress books show their percentage read in the accent colour and finished books say "Finished".

**Why this priority**: Both libraries are offline-capable PWAs, and the private library is frequently used offline (`PRODUCT.md`, spec 006).

**Independent Test**: Go offline with one book downloaded and one book not downloaded, type a query matching both, verify both appear without error, the offline line appears at the top of the panel, the downloaded book shows "On this device", and the other shows a stepped-back cover with "Needs a connection".

**Acceptance Scenarios**:

1. **Given** the browser is offline, **When** the reader types two or more characters, **Then** suggestions appear from the local library data and a single quiet line at the top states "Offline. Books on this device open now."
2. **Given** the browser is offline and a suggested book is not downloaded on this device, **When** the suggestion renders, **Then** it stays in its normal rank order, its cover steps back visually, its title moves to muted ink at readable contrast, and it displays "Needs a connection" (readable visually and to screen readers).
3. **Given** a suggested book has reading progress on this device or synced to the private library, **When** the suggestion renders, **Then** an in-progress book shows "N% read" in the accent colour and a finished book shows "Finished" in muted ink; unread books show no status label.

### User Story 4 - Calm keyboard, clear, and screen-reader operation (Priority: P2)

A reader using a keyboard or screen reader can move through every suggestion and the "See all results" row with arrow keys, activate the highlighted choice with Enter, dismiss with Escape, clear the query with a single Clear control, and hear polite live announcements of suggestion counts without focus ever being stolen from the input.

**Why this priority**: Keyboard navigation, visible focus, and calm low-arousal behaviour are core product commitments (WCAG 2.2 AA and ND-friendly principles).

**Independent Test**: Focus the search field with keyboard only, type two characters, move down through writers, books, and the footer link with Down Arrow, verify focus stays in the input while the active choice highlights clearly without motion, press Escape to close while keeping the typed query, and verify zero axe accessibility violations in light and dark themes.

**Acceptance Scenarios**:

1. **Given** suggestions are open, **When** the reader presses Down Arrow or Up Arrow, **Then** the highlighted suggestion moves sequentially across Writers, Books, and the "See all results" row (wrapping cleanly), with the active item marked visually by a full-row tint and programmatically exposed to assistive technology while typing focus remains in the input.
2. **Given** suggestions are open, **When** the reader presses Escape, **Then** the panel closes while preserving the typed query in the field.
3. **Given** the search field contains text, **When** the reader activates the Clear button, **Then** the text clears, the panel closes, and focus stays in the search input.
4. **Given** a reader types a query with no matching writers or books, **When** the panel updates, **Then** it shows "No writers or books match ‘…’." and "Try part of a title, a writer’s name, or a tag.", with no "See all results" footer link, and announces the empty result politely to screen readers.

### Edge Cases

- **Whitespace-only or 1-character queries**: trimming reduces the query below 2 characters, so the panel stays closed.
- **Accents and typos**: searching "bronte" matches "Brontë"; minor typos in words of 4 or more letters still match, consistent with the existing search page (DR-0008).
- **Book matched only by a tag**: the book appears under Books with a quiet "Tag matches" note so the reader understands why a book whose title and author do not contain the query was suggested.
- **Writer with no portrait or no life dates**: shows a quiet 4:5 initials stand-in and omits the dates line cleanly without awkward gaps.
- **Book with no cover or uncached cover offline**: shows the blind-tooled leather initial stand-in without shifting row layout.
- **Very long book titles**: clamp cleanly without blowing out row height or causing horizontal overflow at 320 px or 390 px.
- **Clicking outside or tabbing away on desktop**: closes the popover immediately without losing the typed text.
- **Navigating between pages**: when a suggestion is chosen, the panel or phone sheet closes cleanly so it never lingers over the destination page.
- **Non-English books**: display the book's language beside author and year only when it is not English (for example, "Alexandre Dumas · 1844 · Finnish").
- **Public library privacy**: on a public library, reading progress reflects only places stored in the visitor's own browser; no network request is sent while typing.

## Requirements

### Functional Requirements

- **FR-001**: The header search field MUST provide live autocomplete suggestions on every page that renders the header, across both the private library and public libraries.
- **FR-002**: Suggestions MUST remain closed and quiet when the trimmed query has fewer than 2 characters, including when the field is focused while empty.
- **FR-003**: On viewports wider than 40 rem, suggestions MUST appear in a raised popover anchored to the right edge of the header search field, widening up to 34 rem (capped within the viewport width) so rich rows have room to breathe without shifting the header.
- **FR-004**: On viewports of 40 rem and below, activating the search field MUST open a full-screen search sheet with a pinned top bar holding the search input, a Clear button when text is present, and a plain Cancel button.
- **FR-005**: Suggestions MUST present at most two labelled groups in a fixed order: **Writers** (up to 3 matches) followed by **Books** (up to 5 matches). A group with zero matches MUST be omitted.
- **FR-006**: Each **Writer** suggestion MUST link directly to that writer's page and display: their 4:5 portrait (or quiet initials plate when unavailable), their name, their life dates when available, and their book count in this library using tabular figures.
- **FR-007**: Each **Book** suggestion MUST link directly to that book's page and display: its 2:3 cover (or blind-tooled leather initial stand-in when absent or uncached), its title, its author(s), its first-published year (falling back to edition year when first-published year is unknown), and its language when not English.
- **FR-008**: When a suggested book has reading progress, it MUST show "N% read" in the accent colour (tabular figures) when in progress or "Finished" in muted ink when finished, and nothing when unread.
- **FR-009**: When a book matches the query solely through a tag (not title or author), the suggestion MUST show a quiet "Tag matches" label.
- **FR-010**: When offline, autocomplete MUST operate entirely from local data without network calls, display one plain line at the top ("Offline. Books on this device open now."), keep every matching book in its normal order, step back the covers of books not on the device, and mark each book as "On this device" or "Needs a connection" both visually and to screen readers.
- **FR-011**: When at least one writer or book matches, a footer row MUST offer "See all N results for ‘…’" (counting total matching books, or linking to `/search?q=…` when only writers or books match) and MUST be reachable by both pointer and keyboard navigation.
- **FR-012**: When the trimmed query has 2 or more characters and matches neither writers nor books, the panel MUST show a plain empty message ("No writers or books match ‘…’." with guidance to try a title, writer, or tag) and MUST NOT show a "See all results" link.
- **FR-013**: The search field MUST include a Clear button (meeting the 24 px target floor and sized cleanly within the 44 px search pill) whenever text is present, replacing the browser's inconsistent default clear glyph.
- **FR-014**: The autocomplete control MUST follow accessible combobox behaviour: keyboard arrow navigation across all visible suggestions and the footer row, Enter to activate the highlighted option (or submit the full search when none is highlighted), Escape to close, visible focus rings, no decorative or entrance motion, and polite live-region announcements of suggestion counts.
- **FR-015**: Typing MUST NOT trigger server requests or Worker CPU usage; all matching MUST run locally in the browser and stay visually calm (no flashing, loading spinners, or unsolicited reordering of results).
- **FR-016**: All visual elements MUST conform to the Longshelf design system (`apps/web/DESIGN.md`): light and dark themes, contrast of at least 4.5:1 for text, tabular figures for counts and percentages, weight 650 rather than italics for UI emphasis, and no one-sided accent bars on rows.

### Key Entities

- **Writer suggestion**: writer identifier, display name, sort name (for initials fallback), optional life dates, optional portrait, and count of books in the current library.
- **Book suggestion**: book identifier, title, author names, display year (first-published year if known, else edition year), optional non-English language name, optional cover, reading status, offline availability on this device, and whether the match was tag-only.
- **Suggestion result set**: bounded list of up to 3 writers, bounded list of up to 5 books, and total matching book count for the full-search footer.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Typing a 2-character or longer query on a 700-book library renders suggestions locally in under 50 ms on a mid-range laptop and under 100 ms on a phone, with zero network requests for search matching.
- **SC-002**: A reader who knows part of a writer's name or book title can open that writer or book page in one selection from the header, without first loading `/search`.
- **SC-003**: Autocomplete passes automated accessibility checks (WCAG 2.2 AA, zero violations) in both light and dark themes, at both 390 px (phone sheet open) and 1280 px (desktop popover open), including keyboard-only traversal.
- **SC-004**: Autocomplete works identically while offline, preserving book order and accurately distinguishing books on this device from books needing a connection.
- **SC-005**: No horizontal overflow occurs at 320 px, 390 px, or 1280 px with long titles, multi-author books, or offline labels.

## Assumptions

- Existing client-side catalogue and author details data already loaded by the browser are sufficient to power writer and book suggestions without adding a new server capability (ASSUMPTION: to verify in planning that writer dates and portraits load lazily or join cleanly without slowing initial page paint).
- On a public library where a visitor has not started any books, book rows remain clean with no reading progress labels; once a visitor starts a book in their browser, local reading progress shows on matching books.
- Existing full-page search (`/search?q=…`) remains unchanged as the destination for Enter without a highlighted suggestion or for "See all N results".
- Collections, genres, series, and recent-search history are deliberately excluded from this spec per the owner's 2026-12-09 scoping choices.

## Not in scope

- Suggesting collections, genres, series, or standalone tag chips (owner, 2026-12-09).
- Zero-query / recent searches or quick-start links on focus before typing (owner, 2026-12-09).
- Highlighting matched substrings inside titles or names (owner, 2026-12-09).
- Full-text search inside book descriptions or book chapters (remains out of scope per DR-0008).
- Server-side or AI search (remains parked per DR-0008).

## Constitution Check

1. **Serves:** I (calm, low-load: quiet until 2 chars, zero motion, no flashing, instant offline clarity), IV (what, not how: behaviour specified without binding to a library), IX (economy: zero Worker CPU, zero new dependencies), XI (honest: zero tracking, no search queries sent to a server).
2. **Violates:** none. Reuses the existing browser search capability and local catalogue data; no new dependency required.
3. **Subtracts:** eliminates an extra page load and second click when a reader already knows the writer or book they want, while deliberately keeping collections, tags, and zero-query clutter out of the dropdown.
4. **Calm:** quiet before 2 characters, raised paper overlay on desktop, uncluttered full-screen sheet on phones, clear offline markings without hiding unavailable books.
 