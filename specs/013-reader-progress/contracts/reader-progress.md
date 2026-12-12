# Contract: the reader's progress

No API. The contract is what tests can query by role and name, and what the counting module promises.

## Bottom bar

| Part | Role and name | Notes |
|---|---|---|
| Thin bar | none (`aria-hidden`) | 2px, filled to the place in the whole book (FR-007, FR-022) |
| Place line | button "Location 412 of 1,340, go to location" or "Page 212 of 358, go to page" | Visible text is the part before the comma |
| Right side | text "6 turns left in chapter" | "1 turn left in chapter"; "End of chapter" at none; empty when it can't be counted |
| Right side after a jump | button "Back to location 412" or "Back to page 212" | Replaces the turns left (FR-012) |

Not there: any percentage, minutes, Story so far, or another device's position (FR-001, FR-002). Page
turns aren't announced (FR-016).

The header shows the chapter name at every width (FR-008). Escape shows and hides the bars when nothing
else is open (FR-010, research R11).

## Go to box

A dialog named "Go to location" or "Go to page". It doesn't dim or block the page.

| Part | Role and name | Notes |
|---|---|---|
| Field | textbox, same name as the dialog | focused on open; number keypad for locations, full keyboard for pages, since they can be "xii" |
| Total | text "of 1,340" | |
| Go | button "Go" | Enter does the same |

| Typed | Result |
|---|---|
| A listed page, or a location in range | goes there |
| A page the book skips | the nearest listed page before it |
| Past the end | the last one |
| Zero | the first one |
| Empty, or not a number or a label in the book | nothing; the box stays open |

Escape or a tap on the page closes it, and focus goes back to the place line.

## Contents

- Description: the title, then "1,340 locations" or "358 pages".
- Each chapter: its name, then its number. No number when it can't be worked out (FR-013).
- The current chapter keeps `aria-current="location"`, in ink on the quiet surface, with no oxblood.
- Last line, by kind: "Locations are counted from the text, so they're the same on every device and at
  any text size." or "These are the page numbers of the print edition."

## Text sheet

Under More settings, after Justify: switch "Page or location while reading", hint "A small number in the
bottom margin", off by default.

On, the text area is shorter by the number's own strip, whether the bars show or not, so nothing moves
when they do. The strip is `aria-hidden` and shows only the number. It's empty before the first and
after the last listed page.

## Kobo notice

"Kobo is further on · Chapter 41". No percentage. "Go there" and "Stay" are unchanged.

## `place-numbers.ts`

- Choosing the kind, cleaning labels, the total and the trust rule are plain functions over a list, with
  no browser page needed.
- The same place gives the same number, whatever the width, text size or page mode.
- The number Contents shows for a chapter is within one of the number the line shows there (SC-004).
