# Feature Specification: Page-based reader progress

**Feature Branch**: `013-reader-progress`

**Created**: 2026-12-12

**Status**: Locked 2026-12-12 (owner). Mock frames 1 to 8 approved by the owner 2026-12-12. Print pages (frames 9 to 13)
added the same day at the owner's request, after research and a council
([research.md](./research.md)). The owner then chose Kindle's names: "Page" for print pages,
"Location" for counted ones.

**Amended by**: [spec 014](../014-reader-scrub/spec.md) (locked 2026-12-12): the bar can be dragged (FR-007), and Back
keeps its place through several moves (FR-012).

**Input**: Owner, 2026-12-11: "I don't like the reader progress bar... I want page based progress as
primary." and "too much oxblood everywhere, I esp want the progress bar to be quiet". Owner,
2026-12-12: "add a minimal progress bar, remove story so far" and "don't want the kobo percentage
when no other percentage is shown elsewhere. chapter name is already in the header". Owner, 2026-12-12:
"use page numbers where present... naming pages depending on what we are using" and, after comparing Kindle and Kobo, "take the kindle
approach".

**Words used here**: a **page** is a page of the print edition, from the book's own list. A **location**
is a counted stretch of the book. A **place number** is whichever of the two the book uses.

Approved design: [`design-mocks/reader-progress.html`](../../design-mocks/reader-progress.html).

## Where we start

The reader's bottom bar shows an oxblood line with a tick for the other device, a whole percent, and
minutes left in the chapter.

- In a long book the percent stays at 0% for about 35 phone page turns.
- The minutes are counted per file section, not per chapter, and read as a countdown.
- On a phone the chapter name is hidden, so nothing says where you are.

A design review and a council (2026-12-11) led to the mock.

**Measured 2026-12-12**, 30 turns from 40% into three public books (Brazilian Tales, Cane, Equiano).
A location is a fixed stretch of the book, the same on every device.

| Screen | Turns before the location changes | Longest it stood still |
|---|---|---|
| Phone, 360px, 20px text | 3 to 4.3 | 4 turns |
| Phone, 360px, 28px text | 6 to 10 | 8 turns |
| Laptop, 1280px, 20px text | about 1 | 2 turns |

Pages run longer, about 1.4 locations each, so they move less often on a phone. The count of
turns left in the chapter changes on every turn, so something still moves.

**Print page numbers**: 139 of the owner's 654 EPUBs (21%) list the pages of their print edition. Three
of those lists can't be used.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See where I am, in pages or locations (Priority: P1)

The owner taps the middle of the page. The bottom bar says "Location 412 of 1,340" and "6 turns left in
chapter", under a thin grey bar. The header names the book and the chapter. Nothing in it is
oxblood.

**Why this priority**: This is the request. It stands on its own without the other stories.

**Independent Test**: Open a long book at phone and laptop widths, turn ten pages with the bars
shown, and check the place number, turns left, bar and chapter name.

**Acceptance Scenarios**:

1. **Given** a book open with the bars shown, **When** the owner looks at the bottom bar, **Then** it
   shows the place number and the total on the left, on one line, with a thin bar along its top edge.
2. **Given** a file section that holds exactly one chapter, in Turn pages, **When** the owner turns a
   page, **Then** the turns left go down by one.
3. **Given** turns can't be counted, **When** the bars show, **Then** the right side is empty.
4. **Given** the same book on a phone and a laptop, **When** both are at the same place, **Then** both
   show the same place number, whatever the text size.
5. **Given** a phone, **When** the bars show, **Then** the header shows the chapter name under the title.
6. **Given** the Kobo is further on, **When** the book opens, **Then** the offer names the device and,
   where there's room, its chapter, with no percentage.

---

### User Story 2 - Go to a page or location (Priority: P2)

The owner taps the place line, types 600 and goes there. If it isn't what they wanted, one tap brings
them back.

**Why this priority**: A place number is most useful when it can be used to get somewhere.

**Independent Test**: Go to a place by touch and by keyboard, then return.

**Acceptance Scenarios**:

1. **Given** the bars are shown, **When** the owner taps the place line, **Then** a small box opens
   above it with the field focused, and the page stays visible.
2. **Given** the box is open, **When** the owner enters 600 and chooses Go, **Then** the book opens
   at location 600 and the box closes.
3. **Given** the owner has just gone to a location, **When** they look at the bottom bar, **Then** "Back
   to location 412" stands in place of the turns left, and one tap returns them to where they were.
4. **Given** the box is open, **When** the owner presses Escape or taps the page, **Then** it closes,
   nothing moves, and focus returns to the place line.

---

### User Story 3 - See where chapters start in Contents (Priority: P2)

Contents shows the place number each chapter starts at, marks the current one, and says once what the
numbers are.

**Independent Test**: Open Contents, compare a chapter's number with the one shown after going there.

**Acceptance Scenarios**:

1. **Given** Contents is open, **When** the owner reads the list, **Then** each chapter shows its
   starting place number, and the header shows the book's total.
2. **Given** a chapter whose start can't be worked out, **Then** its row shows no number.

---

### User Story 4 - A place number while reading (Priority: P3)

The owner turns on "Page or location while reading" under More settings. A small muted number sits in the
bottom margin while the bars are hidden, like a printed page.

**Independent Test**: Turn the switch on, hide the bars, and check the number in Paper and Night.

**Acceptance Scenarios**:

1. **Given** default settings, **When** the bars are hidden, **Then** no number shows.
2. **Given** the switch is on, **When** the bars are hidden, **Then** the number shows below the text
   and never over it.
3. **Given** the switch is on, **When** the bars show or hide, **Then** the text does not move.

### User Story 5 - Print page numbers where the book has them (Priority: P2)

The owner opens a book that lists its print edition's pages. The bottom bar says "Page 212 of 358",
so it matches a paper copy. In every other book it says "Location 412 of 1,340". The name says which
kind it is.

**Independent Test**: Open one book with a print list, one without, and one with a broken list.

**Acceptance Scenarios**:

1. **Given** a book with a usable print list, **When** the bars show, **Then** the line reads "Page
   N of T", where T is the highest page number.
2. **Given** front matter numbered in roman numerals, **Then** the line reads "Page xii", with no
   total.
3. **Given** text after the last print page, **Then** the line reads "After page 358".
4. **Given** a list that can't be used, **Then** the whole book uses locations, with no message.
5. **Given** a print-numbered book, **When** Contents or "Go to page" opens, **Then** both use page
   numbers and say so.

### Edge Cases

- A print number the book skips, such as a blank page: Go to page opens the nearest listed page before it.
- An excerpt whose print pages run 142 to 166 shows those numbers as they are.
- Labels such as "[Pg 250]" show as 250.
- A print list that ends with its copyright page ("iv"): the total is still the highest number.
- The end of a book reads "Location 1,340 of 1,340", never more than the total.
- A book with no contents list: the place number and bar still work; the chapter name and turns left are absent.
- Going to a number past the end goes to the last one; zero goes to the first; an empty field
  does nothing.
- Scroll mode has no turns, so the right side is empty.
- The text size changes: the place number stays, and the turns left are counted again.
- The largest system text size on a 320px screen: the turns left give way before the place line does.
- The book's file is replaced by a new edition: the numbers come from the new file.

## Requirements *(mandatory)*

### Functional Requirements

**Amendments**

- **FR-001**: This spec amends spec 002 FR-004 and its User Story 2, scenario 3. The reader shows
  progress in pages or locations, no longer shows the other device's position in the bottom bar, and the
  further-on offer carries no percentage.
- **FR-002**: The reader's bottom bar MUST NOT show a percentage, minutes, or Story so far.

**Locations**

- **FR-003**: A location MUST be a fixed stretch of the book, counted from the file, so the number
  is the same on every device and at every text size. It stays at the engine's 1,500 bytes.
- **FR-004**: Counted places MUST be called "Location", never "Page". Contents MUST say once:
  "Locations are counted from the text, so they're the same on every device and at any text size."

**Pages**

- **FR-018**: A book with a usable print list MUST show its page numbers everywhere the reader
  shows a place number: the place line, the Go to box, Contents and the number while reading. One book never mixes
  the two kinds.
- **FR-019**: "Page" MUST be used only for pages of the print edition. The box reads "Go to page" and
  accepts roman numerals; in other books it reads "Go to location". Contents says once: "These are the page numbers of the print edition."
- **FR-020**: The total MUST be the highest page number. Roman pages show no total. After the last
  print page the line reads "After page N", and the number while reading is absent.
- **FR-021**: A print list MUST be used only if most of its links lead to a place in the book, its labels
  differ from one another, and its numbers mostly rise. Skipped numbers are fine. Otherwise the whole
  book uses locations.
- **FR-022**: The thin bar MUST show the place in the whole book, whichever kind of number is in use.

**The bars**

- **FR-005**: The bottom bar MUST be one line at every width from 320px: the place number on
  the left and "N turns left in chapter" on the right.
- **FR-006**: Turns left MUST show only in Turn pages and only when the file section holds exactly one
  chapter. Otherwise the space stays empty.
- **FR-007**: A 2px bar along the bottom bar's top edge MUST show how far through the book the reader
  is. It is not a control, and it is hidden from assistive technology, since the place line says the
  same in words.
- **FR-008**: The header MUST show the chapter name at every width. The bottom bar MUST NOT repeat it.
- **FR-009**: The place line, the bar, the current row in Contents and the pressed bookmark MUST use
  ink and grey, with no oxblood. `apps/web/DESIGN.md` is updated to say so for the reader.
- **FR-010**: A key MUST show and hide the bars, so the place line can be reached without touch.

**Go to**

- **FR-011**: The place line MUST be a button that opens a small box with one field, the total and
  Go. It MUST NOT dim the page.
- **FR-012**: After going to a place, "Back to page N" or "Back to location N" MUST stand in place of the turns left until it is
  used or the book is closed, and MUST return to the exact place.

**Contents and the number while reading**

- **FR-013**: Contents MUST show each chapter's starting place number and the book's total.
- **FR-014**: More settings MUST offer "Page or location while reading", after Justify, off by default and
  kept per device. Back to the defaults turns it off.
- **FR-015**: The number MUST sit in its own space below the text, in the muted colour at 4.5:1 or
  better, and be hidden from assistive technology.

**Access**

- **FR-016**: All of it MUST meet WCAG 2.2 AA in Paper, dark and Night, and work by keyboard and screen
  reader. Page turns MUST NOT be announced one by one.
- **FR-017**: The feature MUST NOT add a runtime dependency.

### Key Entities

- **Place number**: a page (the label in the book's list) or a location (1 to the book's total),
  worked out from the place in the file. It is not stored; the saved place stays as it is in spec 004.
- **Reader settings** (spec 010): gains "Page or location while reading", off by default.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 360px and 20px text, the location changes at least once in every 5
  turns in the three measured books.
- **SC-002**: The same place shows the same number at 360px and 1280px, and at 14px and 32px text.
- **SC-003**: The bottom bar stays on one line from 320px to 1280px.
- **SC-004**: Choosing a chapter in Contents lands on the number Contents showed, within one.
- **SC-005**: Zero automated accessibility violations in the bars, the box and Contents, in all three
  themes, at phone and laptop widths.
- **SC-006**: Of the 139 books in the owner's library with a print list, the three known bad ones use
  locations, and at least 130 use pages.
- **SC-007**: In three books checked against their print list, the page shown matches the listed page.

## Assumptions

- Page numbers elsewhere stay as they are: "N% read" on book tiles and the book page's own line
  (spec 002 FR-005) don't change.
- Going to a place counts as a move and syncs like any other, as choosing a chapter does today.
- "Back to location N" isn't drawn in the mock. It follows from the approved frame 6, which promises
  that going back is one tap.

## Out of Scope

- Typing in a print page count for a book that has no list, as Readest allows.
- A setting to choose pages or locations, or to tap through other progress displays, as Kindle has. The
  book decides.
- Saved bookmarks. The mock's Contents shows them, but today the Bookmark button only fills in and is
  forgotten on reload. They need storage and sync, so they get their own spec, and Contents ships
  without that section.
- Selected font and theme tiles, which stay oxblood for now.
- Story so far and AI search, parked while Longshelf stays on Cloudflare's free plan.
- Dimming images at Night, and a first-open hint for the tap zones.
