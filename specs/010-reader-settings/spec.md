# Feature Specification: Reader text settings

**Feature Branch**: `worktree-reader-improvements`

**Created**: 2026-12-01

**Status**: Locked 2026-12-01 (owner). Amended 2026-12-11 (owner agreed, after a council): the
book's own fonts became a choice in the font group (FR-001, FR-017, scenarios 1 and 6, edge cases).

**Input**: User description: "Spec 010, reader text settings. Amends spec 002 FR-004 (text panel
contents) and FR-009 (no hyphenation becomes the default, with an opt-in Justify setting that
hyphenates). Design approved by the owner 2026-12-01: design-mocks/reader-settings.html (phone
bottom sheet, laptop right-hand sheet). Turn pages is already the default page mode. Phone bottom
sheet, one-line option rows, size stepper, six font tiles, theme tiles, page switch; More: line
spacing, margins, weight, letter spacing, justify, book's own fonts, back to the defaults. New fonts
self-hosted, fetched only when chosen, kept for offline. Out of scope: saved presets, reading ruler,
brightness, page-turn animation, tap-zone changes, switching foliate-js to Readest's fork."

## Where we start

The reader's Text panel (spec 002 FR-004) offers size, two fonts, line spacing, margins, scroll or
turn pages, and theme. It opens from the right on every screen.

On a phone the panel breaks. Each set of options sits in a rounded pill that wraps, so a third
option drops to a second line and the pill turns into a lozenge. The panel covers most of the page,
so a change can't be judged until it closes. The owner's screenshot of 2026-11-28 shows this at
342px wide.

Other readers offer more. Kindle, Kobo and Apple Books each ship about ten fonts, and offer
justification, a weight or boldness control, and the publisher's own fonts. Apple adds letter and
word spacing. Research: [Reader findings](https://claude.ai/artifact/DWeYAhCT7AGTENpiGNBczY),
2026-12-01.

Approved design: [`design-mocks/reader-settings.html`](../../design-mocks/reader-settings.html)
(owner, 2026-12-01).

Already done on this branch: Turn pages is the default page mode and is listed first. Settings that
a device has already saved keep their page mode.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Change text on a phone while seeing the page (Priority: P1)

The owner is reading on a phone and taps Aa. A sheet rises from the bottom and the page stays in
view above it. They make the text bigger, try another font and switch to Night, watching each
change on the page as they make it. Nothing in the sheet wraps or overlaps.

**Why this priority**: This is the broken experience the owner reported. With only this story, the
reader is comfortable to adjust on the device it's most used on.

**Independent Test**: At 360px wide, open the Text sheet in a book, change size, font, theme and
page mode, and check that the page stays visible and every option row stays on one line.

**Acceptance Scenarios**:

1. **Given** a phone-width screen, **When** the owner opens Text, **Then** the sheet rises from the
   bottom and the page above it stays visible and undimmed.
2. **Given** the sheet is open, **When** the owner taps the larger-text button, **Then** the page
   text grows at once and the sheet shows the new size in pixels.
3. **Given** the sheet is open, **When** the owner picks a font tile, **Then** the page changes to
   that font and the tile is marked as chosen.
4. **Given** any screen from 320px wide, **When** the sheet is open, **Then** every row of options
   sits on one line with equal widths, and no label is cut off.
5. **Given** a wide screen, **When** the owner opens Text, **Then** the same settings appear in the
   right-hand sheet, where they open today.

---

### User Story 2 - Choose a font that suits the reader (Priority: P1)

A reader picks from six fonts, each shown as "Aa" in its own face: an everyday book face, a sturdy
face for small screens, a classic face for older books, a face with wide language coverage, a
highly legible sans, and a face some dyslexic readers find more comfortable.

**Why this priority**: More and more varied fonts was a direct ask, and it serves different readers
(low vision, dyslexia, classics, older editions with accented or Greek text).

**Independent Test**: Pick each of the six fonts in turn and check that the page uses it, then go
offline and check that a font picked earlier still shows.

**Acceptance Scenarios**:

1. **Given** the Text sheet, **When** the owner looks at Font, **Then** they see six tiles, three
   across: Literata, Source Serif, Garamond, Gentium, Atkinson and OpenDyslexic, each with "Aa" in
   its own face.
2. **Given** a font that hasn't been used on this device, **When** the owner picks it, **Then** it
   downloads once and the page switches to it.
3. **Given** a font picked before, **When** the owner reads offline, **Then** the page shows it.
4. **Given** a font never picked, **When** the reader opens, **Then** that font has not been
   downloaded.

---

### User Story 3 - Fine-tune under More (Priority: P2)

The owner opens More settings to adjust line spacing, margins, weight and letter spacing, to turn
on justified text with hyphens, or to see the book in the fonts its edition was designed with. If
they've lost track of what they changed, "Back to the defaults" puts everything back.

**Why this priority**: These are what other readers offer and what helps particular readers (weight
for low light, spacing for dyslexia). They are used less often than the first view, so they sit one
tap away.

**Independent Test**: Open More, change each setting and check the page, then use Back to the
defaults and check that every setting returns to its default.

**Acceptance Scenarios**:

1. **Given** the Text sheet, **When** the owner opens More settings, **Then** they see line
   spacing, margins, weight, letter spacing and Justify, and on a phone the sheet grows to fit them.
2. **Given** Justify is off, **When** the owner reads, **Then** text is ragged right with no
   hyphens, as today.
3. **Given** the owner turns Justify on, **When** they read, **Then** lines have an even right edge
   and long words break with hyphens in the book's language.
4. **Given** the owner picks Bold weight, **When** they read, **Then** body text is heavier, in
   every font.
5. **Given** the owner picks Wider or Widest letter spacing, **When** they read, **Then** the space
   between letters and between words both grow.
6. **Given** the owner chooses Book's font in the font group, **When** the book carries its own
   fonts, **Then** the page uses them, and Book's font is the one font shown as chosen.
7. **Given** any settings, **When** the owner chooses Back to the defaults, **Then** every setting
   returns to its default at once.

### Edge Cases

- A device saved settings before this spec: values it already holds are kept; new settings start at
  their defaults; anything unreadable falls back to the default.
- A font was chosen but can't be fetched (offline, never downloaded): the page uses Literata and the
  sheet says, in one quiet line, that the font will come back when the device is online. The choice
  is kept.
- Book's font is chosen, but the book names no font: the page uses Literata.
- Book's font is chosen: the owner's size, spacing, margins, theme and page mode still apply; only
  the font comes from the book.
- Justify on a language with no hyphenation rules in the browser: lines are justified without
  hyphens.
- The largest size with Wide margins on a 320px screen: text still fits the column with no sideways
  scroll.
- The sheet is open and the device rotates or the window is resized across the phone width: the
  sheet switches between bottom and side without losing what's open.
- Night theme with Bold weight: text contrast stays inside the calm band.

## Requirements *(mandatory)*

### Functional Requirements

**Amendments to spec 002**

- **FR-001**: This spec amends spec 002 FR-004. The text panel MUST provide size, font, theme and
  page mode on its first view, with Book's font as a choice in the font group, and line spacing,
  margins, weight, letter spacing, Justify and Back to the defaults under More settings.
- **FR-002**: This spec amends spec 002 FR-009. Reading text MUST NOT be hyphenated by default.
  It MAY be hyphenated only while the owner has Justify turned on.

**The sheet**

- **FR-003**: Below a 40rem viewport the Text panel MUST open as a sheet from the bottom, about 60%
  of the screen tall, leaving the page visible and undimmed above it. With More open it MAY grow to
  most of the screen and scroll inside.
- **FR-004**: At 40rem and wider the Text panel MUST open from the right, as today.
- **FR-005**: Every row of options MUST stay on one line with equal-width options at any width from
  320px, with no label cut off.
- **FR-006**: Every change MUST apply to the page at once, while the sheet stays open.
- **FR-007**: The sheet MUST close by its close button, by Escape, and by a tap on the page outside
  it, and focus MUST return to the Aa button.

**First view**

- **FR-008**: Size MUST be a smaller and larger button pair with the current size shown in pixels
  between them. It MUST offer at least 12 steps from 14px to 32px, with today's default size kept.
- **FR-009**: Font MUST offer six choices as tiles, each showing "Aa" in its own face with its name:
  Literata (default), Source Serif 4, EB Garamond, Gentium Book Plus, Atkinson Hyperlegible Next and
  OpenDyslexic.
- **FR-010**: Theme MUST offer three tiles with a swatch each: System (named "Match system" to
  assistive technology), Paper and Night.
- **FR-011**: Page MUST offer Turn pages (default) and Scroll, in that order.

**More settings**

- **FR-012**: More settings MUST be a disclosure, closed when the sheet opens.
- **FR-013**: Line spacing (Tight, Normal, Loose) and Margins (Narrow, Medium, Wide) MUST keep their
  current options and defaults.
- **FR-014**: Weight MUST offer Regular (default), Medium and Bold, and apply to body text in every
  font.
- **FR-015**: Letter spacing MUST offer Normal (default), Wider and Widest, and each step MUST
  widen word spacing as well as letter spacing.
- **FR-016**: Justify MUST be a switch, off by default. On, it justifies body text and hyphenates it
  in the book's language.
- **FR-017**: Book's font MUST be a choice in the font group, after the six fonts, not chosen by
  default. Chosen, the page uses the fonts the book names, with Literata where it names none.
  Choosing a font tile again brings that font back. (Amended 2026-12-11; it was a switch under
  More settings, with the chosen tile filling in where the book had no font.)
- **FR-018**: Back to the defaults MUST return every text setting to its default in one action,
  with no confirmation, since every setting is one tap to change back.

**Fonts**

- **FR-019**: Every font MUST be served by Longshelf itself under a licence that allows it (SIL Open
  Font License or equivalent), with the licence kept beside the font files.
- **FR-020**: A font MUST NOT be downloaded until it is chosen on that device. Once chosen, it MUST
  be kept for offline reading like the app's own files.
- **FR-021**: The tile previews MUST NOT download all six fonts at full size each time the sheet
  opens.

**Settings and access**

- **FR-022**: Settings MUST stay per device, in the existing settings store, and apply to every book
  on that device. Unknown or missing values MUST fall back to their defaults.
- **FR-023**: The sheet MUST meet WCAG 2.2 AA in Paper, dark and Night, keep the 3px focus ring,
  and work by keyboard and screen reader: option groups as radio groups, Justify and Book's own
  fonts as switches, and the size announced when it changes.
- **FR-024**: The sheet MUST respect reduced motion.
- **FR-025**: The feature MUST NOT add a runtime dependency.

### Key Entities

- **Reader settings**: one per device. Size, font, theme, page mode, line spacing, margins, weight,
  letter spacing, Justify and Book's own fonts, each with a default.
- **Reading font**: name, licence, the files for its weights and styles, and whether it is kept on
  this device.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At every width from 320px to 640px, no option row in the sheet wraps and no label is
  cut off.
- **SC-002**: On a phone, at least a third of the page stays visible above the sheet's first view.
- **SC-003**: Each first-view setting is one tap after opening the sheet, and each More setting is
  two.
- **SC-004**: Opening a book with default settings downloads no new font files.
- **SC-005**: A font picked once shows offline in every book on that device.
- **SC-006**: Zero automated accessibility violations in the sheet in all three themes, at phone and
  laptop widths.
- **SC-007**: A device with saved settings opens with the same look as before, except where it had
  never saved a page mode.

## Assumptions

- Fonts are self-hosted variable woff2 from their upstream repositories, like Literata and Atkinson
  (JOURNAL, spec 001). Each is about 100 to 400 KB.
- OpenDyslexic is offered because readers ask for it and Kindle and Kobo ship it. A 2026
  meta-analysis found no reliable gain in reading speed or accuracy, so the spec makes no claim
  about it beyond choice and comfort.
- The browser's own hyphenation is enough for Justify; no hyphenation dictionary is bundled.
- "Book's own fonts" changes only the font. Publisher layout overrides beyond fonts are out of
  scope.
- Heading and chapter-opening typography (Literata, The Natural Chapter Rule) stay as they are,
  whatever body font is chosen.

## Out of Scope

- Saved presets or themes of settings.
- A reading ruler.
- Brightness or warmth controls.
- Page-turn animation.
- Changes to tap zones for turning pages.
- Moving the foliate-js submodule to Readest's fork: done separately, DR-0017 (2026-12-10).
