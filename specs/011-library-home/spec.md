# Feature Specification: The Library is home

**Feature Branch**: `011-library-home`

**Created**: 2026-12-05

**Status**: Approved in the live design review (owner, 2026-12-05); build go-ahead given the same day

**Input**: Owner, 2026-12-05:
"Remove the home page and instead use the library page as home.
Include a redesigned, more compact "now reading" list.
Move the read next there too.
I don't love the separation of all books vs recent books, that should just be an ordering setting of all books?
The experience of scrolling the whole library isn't great. Research, debate."

Approved preview: `design-mocks/library-home.html`.
Research, options and the council's debate are summarised in `research.md`.

## Where we start

Home leads with the current book, then Also reading, Read next, a link to the library and the latest news.
The Library is a separate page with seven tabs, two of which list the same books twice:
Recently added, and All Books by title.
The public library's All Books tab is 54 phone screens long, with no way to jump except an A–Z rail.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One page to open (Priority: P1)

The owner opens Longshelf and lands on the Library.
The books they're reading sit at the top as compact rows, then the tabs.
There is no separate Home.

**Independent Test**: open `/`; the Reading rows and the tabs are on the same page, and `/library` leads there too.

**Acceptance Scenarios**:

1. **Given** books in progress, **When** the owner opens `/`, **Then** Reading shows the three most recent as bar-only rows, and a "N more" button shows the rest.
2. **Given** an old link to `/library?tab=authors`, **When** it is opened, **Then** it lands on `/` with the Writers tab open.
3. **Given** a row whose Kobo place differs by 2% or more, **When** it shows, **Then** a grey tick marks the Kobo's place on the same bar, and the screen-reader name says both places.

### User Story 2 - All books, one shelf, three orders (Priority: P1)

The Books tab is the only list of all books.
A quiet switch orders it by Recent, Title or Author, and another shows it as a grid or a list.
Both are remembered on this device.

**Acceptance Scenarios**:

1. **Given** Recent, **Then** books group under This week and then month headings, newest first.
2. **Given** Title, **Then** they group by first letter, ignoring "The", "A" and "An". **Given** Author, by the writer's surname letter.
3. **Given** the owner reloads, **Then** the order and view they chose are still chosen.

### User Story 3 - Getting through a long shelf (Priority: P1)

A scrubber rail on the right jumps through the groups: letters under Title and Author, years with a mark per month under Recent.
Once the tabs have scrolled away, a round button in the corner returns to the top of the books, not the top of the page.

**Acceptance Scenarios**:

1. **Given** the owner drags along the rail, **Then** the shelf follows and a bubble names the group.
2. **Given** the owner is deep in the shelf, **When** they press the corner button, **Then** the tabs are back at the top of the screen and keyboard focus is on the chosen tab.

### User Story 4 - Read next, folded away (Priority: P2)

On the owner's library, with AI on, Books opens with one line: "Read next", with a count.
Opening it shows one sideways row of suggestions, title and author only.
Open or closed is remembered on this device.

### User Story 5 - Writers with faces (Priority: P2)

The Writers tab lists writers with their portrait, or a quiet initials plate where there is none, grouped by surname, with the same rail.

### User Story 6 - The public library's front page (Priority: P2)

A visitor lands on the library's line and a count, then the tabs, with Collections first.
"Continuing" shows above the tabs only once they have started a book on this device (Amendment 1: "Continue reading", as covers).

### Edge Cases

- Nothing in progress: no Reading section at all, the tabs lead.
- A library with no news, genres or collections: that tab isn't shown. A link to a hidden tab opens Books.
- Read next empty or AI off: no Read next line.
- Offline: rows for books not on this device stay readable and say "Needs a connection", as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/` is the Library. `/library` (with any `?tab=`) redirects to `/` keeping the query. Author and shelf pages keep their addresses.
- **FR-002**: Reading (owner) and Continuing (public) show bar-only rows: small cover, title, author, one bar in oxblood, a grey Kobo tick when the other place differs by 2 or more points. At most three, then a "N more" toggle. The whole row is one link to the reader.
- **FR-003**: Story so far stays in the reader, opened from its recap control. It leaves the front page.
- **FR-004**: Tabs, owner: Books · Writers · Collections · Genres · News & magazines · Downloaded. Public: Collections · Books · Writers · Genres · Downloaded. A tab with nothing in it is not shown.
- **FR-005**: Books has a Recent · Title · Author switch and a grid · list switch, written as words and icons; the chosen one is ink with an oxblood underline. Both are stored per device.
- **FR-006**: A scrubber rail serves Books and Writers, with a bubble while dragging. Each group is also an ordinary link for keyboard and single taps; targets meet WCAG 2.5.8.
- **FR-007**: A corner back-to-top button appears once the tabs scroll away and returns to the tabs.
- **FR-008**: Read next is a closed disclosure at the top of Books, owner and AI only, with no reason lines. Its open state is stored per device. More like this on a book page keeps its reasons.
- **FR-009**: The header loses Home. The owner's library has no nav; the wordmark leads to `/`. Search says "Search".
- **FR-010**: The update status is an icon with a tooltip, "Updated N min ago", shown on both libraries only when the last update was within 7 days. Offline and sign-in states always show, as today.
- **FR-011**: Status lines on covers are quiet: "N% read" in oxblood at normal weight, "Finished" muted. Group headings are a step smaller than today.

### Key Entities

- **Shelf order**: `recent | title | author`, per device.
- **Shelf view**: `grid | list`, per device.
- **Read next open**: boolean, per device.

## Success Criteria *(mandatory)*

- **SC-001**: Opening the app shows what you're reading and the shelf on one page, with no extra tap.
- **SC-002**: From anywhere in a 700-book shelf, any group is two gestures away (rail) and the top of the books one press away (corner button).
- **SC-003**: The page passes axe (WCAG 2.2 AA) in both themes at 390 and 1440 px.
- **SC-004**: No book appears in two lists on the front page.

## Not in scope

- Numbered pages and Show more: tried in the preview and set aside for the scrubber.
- A Writers row above the tabs: Writers is a tab.

## Decisions this changes

- DR-0002: "Home is for reading: the current book leads" gives way to DR-0016.
- DR-0003: Read next was "shown on Home" with a reason per book. It moves into Books, without reasons there.

## Amendment 1 (locked 2026-12-08): Continue reading, as covers

Owner, 2026-12-08: "I want an impeccable redesign session for the continuing experience. I want it more minimal."
Three directions were drafted in `design-mocks/continuing.html`; the owner chose B, covers, asked for the wording to be researched, and locked the result ("accept your findings, spec, lock, build").

- **FR-012**: On a public library, the section above the tabs is a shelf of covers, not rows: each book's cover, its progress as one thin oxblood line under it, and its title in at most two lines. No author, no rules, no "N more": the line scrolls sideways when it holds more than fit. Each book is one link to the reader; its name says the title, the author and the percentage. A book that needs a connection keeps the cover's away state and says so in its name.
- **FR-013**: The heading is "Continue reading", the same words as the button on a book page (research: Apple Books names this section "Continue Reading"; Baymard found a bare "Continue" ambiguous; NN/g prefers a verb with its noun; "In progress" reads as a task list). Under the covers, one quiet line: "Kept on this device." It replaces the "On this device" note beside the heading.
- **FR-014**: The owner's Reading rows (FR-002) stay as they are: they carry the other device's tick and follow the Reading Leads Rule.

## Constitution Check

1. **Serves:** glanceable (one page, finite top section), the Same Place Rule (order and view remembered), low arousal.
2. **Violates:** none. No new dependency.
3. **Subtracts:** one page, one duplicate tab, the Also reading ledger, the current-book hero and the Writers row.
4. **Calm:** quieter controls, no reason lines on the front page, nothing that looks stale.
