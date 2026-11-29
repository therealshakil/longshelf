# Feature Specification: Offline mode

**Feature Branch**: `006-offline-mode`

**Created**: 2026-11-28

**Status**: Locked by the owner 2026-11-28

**Input**: User description: "Offline mode for the Longshelf web app (number it 006; 005 is reserved for device progress). Build the owner-approved design in design-mocks/offline-mode.html (approved 2026-11-28). (1) A quieter, icon-only Download control on the book page, like music apps. (2) A Downloaded tab in the Library: last, icon only, set apart on the right. (3) Offline, books not on this device keep their place in shelves and search, faded and labelled 'Needs a connection'. (4) A monochrome typeset binding wherever a cover isn't available. Builds on spec 004 and DR-0008. No new dependencies."

## Where we start

Spec 004 already delivers, and this spec does not redo:
- Downloading a book to this device, keeping it in step with the library, and reading it with no connection.
- The storage page, which lists downloads with sizes and removes them.
- The app starting with no connection, or a weak one, at any page (fixed 2026-11-28).
- A ✓ on the covers of downloaded books, and a calm message in the reader when a book isn't on this device.

What is missing, from the owner's own use: the Download button is louder than it needs to be; downloaded books are scattered through the shelves with no place of their own; offline, every book looks equally available until it's tapped; and a missing cover shows as an empty grey box.

The approved design is [design-mocks/offline-mode.html](../../design-mocks/offline-mode.html). Where this spec and the mock differ, the mock wins on look and this spec wins on behaviour.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what's on this device, in one place (Priority: P1)

The owner is about to lose signal and wants to check what they can read. They open the Library and tap the download mark at the end of the tabs. Every downloaded book is there, the one they're reading first, with its size and the total.

**Why this priority**: This is the owner's biggest gap offline. Without one place to look, they have to remember which books they downloaded or hunt for ticks.

**Independent Test**: Download three books, read one of them, open the Library's Downloaded tab: all three are listed, the one just read first, with sizes that add up to the total shown. Remove one from the storage page and it leaves the tab.

**Acceptance Scenarios**:

1. **Given** books downloaded on this device, **When** the owner opens the Downloaded tab, **Then** every one is listed with its cover, title, author, read status and size, most recently read first.
2. **Given** the Downloaded tab, **When** the owner reads the line above the books, **Then** it gives the number of books and the space they use, and links to the storage page.
3. **Given** nothing is downloaded, **When** the owner opens the tab, **Then** it says "Nothing on this device yet." and how to download a book.
4. **Given** any Library tab, online or offline, **When** the owner looks at the tab row, **Then** the Downloaded tab is last, shown as the download mark only, set apart on the right; on a phone it stays in view while the other tabs scroll.
5. **Given** the app is offline, **When** the owner opens the Library, **Then** the offline line links straight to the Downloaded tab.

---

### User Story 2 - Know before tapping what opens offline (Priority: P2)

On a train with no signal, the owner browses All Books and searches for a title. Books on this device look as they always do. Every other book is still in its place, but its cover is faded and a line beneath says "Needs a connection".

**Why this priority**: Today the owner only finds out a book won't open after tapping into it. Marking it in place saves those dead ends without hiding anything.

**Independent Test**: Download one book, go offline, open All Books and search for a word that matches both it and other books. The downloaded book looks normal and says "On this device" in search; the others are faded with "Needs a connection" and still open their book page.

**Acceptance Scenarios**:

1. **Given** the app is offline, **When** the owner views any shelf of books, **Then** books not on this device show a faded, greyscale cover and the line "Needs a connection", and keep their position.
2. **Given** the app is offline, **When** the owner searches, **Then** results keep their order; downloaded ones show "On this device" and the others are faded with "Needs a connection".
3. **Given** a faded book, **When** the owner taps it, **Then** its book page opens as usual.
4. **Given** the app is online, **When** the owner views shelves and search, **Then** nothing is faded and neither line shows; the ✓ on downloaded covers stays.

---

### User Story 3 - A quieter Download on the book page (Priority: P3)

The owner opens a book page. Beside Continue reading sits a single round download mark, not a second labelled button. They tap it: a ring fills as it downloads, then it becomes a filled tick. Tapping the tick offers to remove it.

**Why this priority**: It's a refinement of something that works. The owner asked for it, and it should land with the Downloaded tab since both use the same mark.

**Independent Test**: On a book page, tap the download mark, watch the ring fill, see the tick; tap the tick, choose Remove from this device, and the mark returns to the arrow.

**Acceptance Scenarios**:

1. **Given** a book not on this device, online, **When** the owner views its page, **Then** Continue reading is the only strong action and the download mark sits beside it, named "Download" with the size for screen readers and on hover.
2. **Given** a download in progress, **When** the owner watches the mark, **Then** a ring shows how far it has got, and tapping the mark stops it, keeping nothing half-saved.
3. **Given** a downloaded book, **When** the owner taps the tick, **Then** a small menu shows "On this device" with the size, Remove from this device, and All downloads; nothing is removed by that first tap.
4. **Given** a newer copy of a downloaded book in the library, **When** the owner views its page, **Then** the tick carries a small dot, and its menu offers Update first; the old copy opens until then.
5. **Given** the app is offline and the book is not on this device, **When** the owner views its page, **Then** the mark shows as unavailable, named "Download when you're online".
6. **Given** not enough space, or a dropped connection, **When** a download can't finish, **Then** a short message under the action row says so and how to go on, and the mark returns to the arrow.
7. **Given** any book page, **When** the owner reads Details, **Then** the file's format and size are listed there.

---

### User Story 4 - A calm stand-in when there's no cover (Priority: P4)

Some books have no cover in Calibre, and offline some covers haven't been saved yet. Instead of an empty grey box, the owner sees a plain binding with the title and author set in the book's own typeface.

**Why this priority**: Empty boxes make shelves hard to scan, especially offline. It is small, and it supports Stories 1 and 2.

**Independent Test**: Open a shelf that includes a book with no cover in Calibre; open the Library offline on a device that hasn't seen some covers. Every such book shows the binding with its title and author; in search rows it shows the title's first letter.

**Acceptance Scenarios**:

1. **Given** a book with no cover, or a cover that can't load, **When** it appears anywhere a cover would, **Then** a monochrome binding shows its title and author, with a short rule between them.
2. **Given** the binding at a small size (search rows, Home's ledger), **When** words would be too small to read, **Then** it shows the title's first letter, skipping a leading "The", "A" or "An".
3. **Given** a binding is showing, **When** the real cover becomes available, **Then** the cover replaces it without the layout moving.
4. **Given** the binding, **When** viewed in light, dark or Night, **Then** it uses only the page's own neutral colours, never the accent.

---

### Edge Cases

- **The connection drops while the owner is looking at a shelf**: faded covers and labels appear without a reload, and go again when it returns.
- **A weak signal, not none**: when the app is using its saved library because the network didn't answer, it counts as offline for marking books.
- **A book left the library but is still downloaded**: it stays on the Downloaded tab and opens, as spec 004 already allows.
- **Storage was cleared by the device**: the Downloaded tab shows only what is really still there.
- **A downloaded book that has never been read**: it is listed after the books that have been read, newest download first.
- **News and magazine issues that are downloaded**: they appear on the Downloaded tab like books.
- **A very long title on the binding**: it wraps and is cut off cleanly after a few lines; the full title is always in the text beside or below it.
- **Download started on another tab of the app**: the mark and the Downloaded tab show the same state in both.

## Requirements *(mandatory)*

### Functional Requirements

**Download control (book page)**
- **FR-001**: The book page MUST show downloading as one round icon control beside Continue reading, replacing the labelled Download button. Continue reading MUST remain the only strong action.
- **FR-002**: The control MUST show distinct states, each with its own accessible name, shown on hover: not downloaded (outline arrow); downloading (a ring showing progress, with a stop mark); on this device (filled tick); newer copy ready (tick with a small accent dot); offline and not downloaded (unavailable cloud mark).
- **FR-003**: Tapping during a download MUST stop it and keep nothing partial.
- **FR-004**: Tapping the tick MUST open a small menu with "On this device" and the size, Remove from this device, and All downloads (which opens the Downloaded tab). When a newer copy is ready, Update with its size MUST come first. One tap MUST never remove a download.
- **FR-005**: Not-enough-space and stopped-download messages MUST appear as one short line under the action row, with the way forward (free space, or tap to try again).
- **FR-006**: The book page's Details MUST list the file format and size.

**Downloaded tab (Library)**
- **FR-007**: The Library MUST have a Downloaded tab, always last, shown as the download mark alone with the accessible name "Downloaded", set apart from the other tabs on the right. On narrow screens it MUST stay in view while the other tabs scroll. Its position MUST NOT change between visits, devices, or online and offline.
- **FR-008**: The tab MUST list every book and issue downloaded on this device: cover, title, author, read status and size. Order: most recently read first, then never-read downloads, newest first. It MUST NOT show the ✓ mark, since everything on it is downloaded.
- **FR-009**: Above the list, one line MUST give the count and total size, and link to the storage page.
- **FR-010**: With nothing downloaded, the tab MUST show "Nothing on this device yet." and one line on how to download a book.
- **FR-011**: The tab MUST work fully offline.

**Offline marking**
- **FR-012**: When the app is offline (no connection, or the library was loaded from the saved copy because the network didn't answer), every shelf of books and every search result MUST mark books not on this device: faded greyscale cover plus the words "Needs a connection". Their position and order MUST NOT change.
- **FR-013**: Offline, search results for downloaded books MUST say "On this device".
- **FR-014**: Text on marked books MUST keep the contrast the design requires (WCAG 2.2 AA); only the cover fades. Colour MUST NOT be the only sign.
- **FR-015**: Marked books MUST still open their book page.
- **FR-016**: Marking MUST appear and clear as the connection changes, without a reload.
- **FR-017**: The Library's offline line MUST give the number of books on this device and link to the Downloaded tab.

**Missing covers**
- **FR-018**: Wherever a cover would show, a book with no cover, or a cover that can't load, MUST show a monochrome typeset binding: title, a short rule, author, in the page's neutral colours.
- **FR-019**: At sizes too small to read words, the binding MUST show the title's first letter, skipping a leading "The", "A" or "An".
- **FR-020**: When the cover becomes available, it MUST replace the binding with no layout shift.
- **FR-021**: Downloading a book MUST also keep its cover on this device, so a downloaded book never shows the binding offline unless it has no cover at all.

**Throughout**
- **FR-022**: Every new control MUST meet the product's floor: 44px primary targets, the 3px focus ring, keyboard access, and screen-reader names.
- **FR-023**: All of this MUST work in light, dark and Night, at phone and desktop widths.

### Key Entities

- **Download on this device**: a book file kept for offline reading (from spec 004), with its size, when it was downloaded, and whether a newer copy exists. Now also has its cover kept with it.
- **Connection state**: online, or offline (none, or not answering). Decides whether books are marked.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening the app, the owner reaches the list of downloaded books in 2 taps or fewer, online or offline.
- **SC-002**: Offline, in shelves and search, every book that won't open is marked before it is tapped: 0 unmarked books lead to the "isn't on this device" message in testing.
- **SC-003**: Offline, every book still appears exactly where it does online (same count and order in each shelf and search).
- **SC-004**: No empty cover boxes: every book with a missing or unloadable cover shows its title and author (or first letter at small sizes).
- **SC-005**: Every new state passes the automated accessibility checks in light and dark at phone and desktop widths, with no new violations.
- **SC-006**: The owner confirms on their phone that the book page feels quieter and the Downloaded tab is easy to find.

## Assumptions

- The approved mock is the visual source of truth; DESIGN.md's rules apply (one accent, weight for emphasis, no new motion beyond the ring filling as the download progresses).
- The ring's progress is the existing download progress from spec 004; no new progress source.
- "All downloads" in the tick's menu opens the Downloaded tab; the storage page stays reachable from the tab's note line and the no-space message.
- Covers are not saved in bulk ahead of time; the binding covers the gap. Only downloaded books keep their covers (FR-021).
- Home's shelves follow the same offline marking where they show books, since they use the same book tiles.
- No new dependencies; icons come from the existing icon set.
- Out of scope: downloading in bulk, automatic downloads, changing the storage page, Kobo progress (spec 005).
