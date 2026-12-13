# Feature Specification: Drag the progress bar

**Feature Branch**: `014-reader-scrub`

**Created**: 2026-12-12

**Status**: Locked 2026-12-12 (owner). Mock approved the same day, with the dot shown.

**Input**: Owner, 2026-12-12: "I'd like scribbing through pages via the progress bar, research", then
"council", "I like the approach, mock it" and "I love it, show the dot".

Approved design: [`design-mocks/reader-scrub.html`](../../design-mocks/reader-scrub.html).
Research and council: [research.md](./research.md).

**Words used here**: **page**, **location** and **place number** mean what they do in
[spec 013](../013-reader-progress/spec.md). The **bar** is the thin progress bar. The **label** is the small
box that says where you'd land.

## Where we start

Spec 013 shows how far through the book you are on a thin grey bar that can only be looked at. To
move, you type a number in Go to, choose a chapter, or turn pages. None of these lets you move roughly,
the way a thumb riffles a paper book.

Going to two places in a row also loses where you were reading, because Back then leads to the
first landing.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Drag to another part of the book (Priority: P1)

The owner presses the bar and drags. A label names the chapter and the place number. The page stays
still. They let go, and the book opens there.

**Why this priority**: This is the request. It stands on its own without the other stories.

**Independent Test**: Open a long book on a phone, drag to about the middle, let go, and compare the
place line with the label.

**Acceptance Scenarios**:

1. **Given** the bars are shown, **When** the owner looks at the bar, **Then** it has a small dot at their
   place.
2. **Given** the owner drags along the bar, **When** their finger moves, **Then** the label shows the
   chapter and place number under it, a thin mark stays at their own place, and the page doesn't move.
3. **Given** the label says "Location 600", **When** the owner lets go, **Then** the book opens there and
   the place line says "Location 600".
4. **Given** the owner taps the bar without dragging, **Then** the book opens at that point, the same way.
5. **Given** a drag in progress, **When** the owner drags up past the label and lets go, or presses
   Escape, **Then** nothing moves and their place is as it was.
6. **Given** a book with print pages, **When** the owner drags, **Then** the label says "Page" and the
   book opens on the page the label named.

---

### User Story 2 - Get back to where I was reading (Priority: P1)

The owner drags three times, looking for a scene. One tap on Back returns them to where they were reading
before the first drag.

**Why this priority**: Dragging is a way of looking around. It's only safe if your place is kept.

**Independent Test**: Drag twice, then use Go to, then Back.

**Acceptance Scenarios**:

1. **Given** the owner was reading at location 412, **When** they drag to 600 and then to 900, **Then**
   the line says "Back to location 412", and one tap returns there.
2. **Given** they went to 600 and then turned a page, **When** they drag again, **Then** Back leads to
   the page they had turned to.
3. **Given** they went to 600 and turned a page, **When** they haven't moved by drag or Go to since,
   **Then** Back still leads to 412.
4. **Given** any mix of drags and Go to, **Then** Back follows the same rule.

---

### User Story 3 - See the words there before letting go (Priority: P2)

The owner holds their finger still for a moment. The label shows the first words at that spot, so they can
tell whether it's the part they want.

**Why this priority**: It saves opening places just to look. Dragging works without it.

**Independent Test**: Drag, pause, read the words, let go, and find them on the screen that opens.

**Acceptance Scenarios**:

1. **Given** a drag, **When** the finger pauses, **Then** the first words there appear in the label.
2. **Given** words are showing, **When** the finger moves on, **Then** they go, and the label keeps its
   size and position.
3. **Given** words that can't be read, **Then** their space stays empty and letting go still works.

---

### User Story 4 - Move through the book without dragging (Priority: P2)

The owner reaches the bar by keyboard or screen reader, steps to a place and opens it.

**Independent Test**: Using only a keyboard, move on by a chapter and open it; then cancel a second move.

**Acceptance Scenarios**:

1. **Given** the bar has focus, **When** the owner presses an arrow key, **Then** the label moves by one
   place number and the page doesn't move. Page Up and Page Down move by a chapter, Home and End to the ends.
2. **Given** the label is showing, **When** the owner presses Enter, **Then** the book opens there.
3. **Given** the label is showing, **When** the owner presses Escape or leaves the bar, **Then** nothing
   moves.
4. **Given** a screen reader, **When** the value changes, **Then** it says the place number, the total and the
   chapter.

### Edge Cases

- The finger goes past either end of the bar: the label stops at the first or last place.
- The finger returns to where it started, and lets go: nothing moves, and no Back appears.
- The system takes over the touch, for a call or a system gesture: it counts as cancelled.
- The Go to box is open: pressing the bar closes it.
- A place before the first chapter, or a book with no contents list: the label shows the number alone.
- Print pages: roman numerals, "Before page" and "After page" read as they do in spec 013. Letting go
  in "Before page" opens the start of the book; in "After page", the spot under the finger.
- The owner lets go before the words appear: the book still opens there.
- Scroll mode: the same, with no turns.
- A very short book: every place can be reached.

## Requirements _(mandatory)_

### Functional Requirements

**Amendments**

- **FR-001**: This spec amends spec 013. FR-007: the bar becomes a control, reachable by assistive
  technology. FR-012: what Back leads to after several moves is settled by FR-010 here.

**The bar**

- **FR-002**: The bar MUST show a small grey dot at the owner's place whenever the bars are shown. It
  thickens, with a larger handle, while it is pressed, hovered or focused.
- **FR-003**: The bar MUST have a touch area at least 24px tall inside the bottom bar. It MUST NOT overlap the
  page or the place line.
- **FR-004**: The space kept free under the text MUST grow to match the taller bottom bar, so the bar never
  covers text, and the text never moves when the bars show or hide.
- **FR-005**: All of it MUST use ink and grey, with no oxblood, and MUST appear without animation.

**Dragging**

- **FR-006**: While the bar is pressed or dragged, a label MUST show the chapter and the place number there.
  It keeps one size and one position, and doesn't follow the finger.
- **FR-007**: The page MUST NOT move, and the place MUST NOT be saved or synced, until the owner lets go
  or presses Enter.
- **FR-008**: Letting go MUST open the place the label named. In a print-page book this is the named page,
  though its position along the bar may be an estimate.
- **FR-009**: Dragging up past the label, or pressing Escape, MUST cancel. Past the label, it says
  "Let go to stay where you are". The bottom line says "Drag up to cancel" during a drag. Escape during a
  drag MUST NOT also hide the bars.

**Back**

- **FR-010**: Back MUST lead to where the owner was before the first of a run of moves. A run is any
  number of drags and Go to moves with no page turn between them. After a page turn, the next
  move starts a new run. Back stays until it is used or the book is closed.

**Words**

- **FR-011**: When the finger pauses, the label MUST show the first words at that spot, up to two lines.
  Reading them MUST NOT move the page or save anything.

**Access**

- **FR-012**: The bar MUST work by keyboard as in User Story 4, and MUST NOT turn pages while it has focus.
- **FR-013**: A single tap on the bar MUST do what a drag does, so no drag is ever needed.
- **FR-014**: All of it MUST meet WCAG 2.2 AA in Paper, dark and Night. Go to stays as it is, since some touch
  screen readers find sliders hard.
- **FR-015**: The feature MUST NOT add a runtime dependency.

**Thumbs** (added 2026-12-13, after the owner tried it on a phone; mock
[`reader-scrub-touch.html`](../../design-mocks/reader-scrub-touch.html), approved the same day)

- **FR-016**: On a touch screen, the bar's touch area MUST be at least 44px tall, at least 8px from the place
  line, and at least 44px from each side of the screen, where phones read a back swipe. No line of text may be
  lost to it in Turn pages. With a mouse the bar stays as it was.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In three books, at 360px and 1280px, the place line after letting go always matches the
  label.
- **SC-002**: After five moves in a row, Back returns to the exact starting place.
- **SC-003**: A cancelled drag leaves the saved place unchanged, every time.
- **SC-004**: On the owner's phone, the label keeps up with the finger, and the words appear within
  half a second of pausing.
- **SC-005**: The words shown are on the screen that opens, in 10 of 10 places tried.
- **SC-006**: Zero automated accessibility violations at rest and during a drag, in all three themes, at
  phone and laptop widths.
- **SC-007**: No line of text is covered at 320px, 360px or 1280px with the bars shown.

## Assumptions

- A drag is for finding the neighbourhood. On a phone one pixel is about four locations in a long book,
  so exact places are reached by Go to or by turning pages.
- The bottom bar grows by about 22px and the space under the text by about 18px, so some screens hold one
  line less. The owner saw this in the mock.
- As with Go to, opening a place counts as a move and syncs. Back restores the place but not the
  "furthest read" record, which only the parked Story so far uses.
- The words may sit a little below the top of the screen, because pages break where they break.
- The bar runs left to right in every book, as it does today.
- It's built on spec 013, and merges with it in one PR (owner, 2026-12-13).

## Out of Scope

- A picture of the page while dragging, or a page that follows the finger (research R2).
- Finer movement by dragging away from the bar, chapter marks on the bar, and a list of past places.
- Back after choosing a chapter in Contents or taking the further-on offer.
- Changing how "furthest read" is kept.
