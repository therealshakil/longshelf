# DR-0016: The Library is home

Status: **accepted** (owner, 2026-12-05, in the live design review). Applies to spec 011.
Replaces DR-0002's "Home is for reading: the current book leads". Changes DR-0003's Read next.

## Context

Home and the Library were two pages.
Home led with the current book, Also reading, Read next and the latest news.
The Library had seven tabs, and two of them listed the same books twice: Recently added, and All Books by title.
The owner found the split unhelpful, and scrolling a long library tiring.
A 441-book public library ran to 54 phone screens.

## Options

| Option | What it means | Verdict |
|---|---|---|
| **One page (chosen)** | Reading rows, then the tabs; Books is the only list, ordered by Recent, Title or Author | One place to open; no book listed twice |
| Keep Home, trim it | A shorter Home with a link to the Library | Still two pages and two lists |
| Pages | Numbered pages labelled by range, like "Do–Ka" | Tried in the preview; set aside for the scrubber |
| Show more | 48 books at a time | Tried; the footer stays out of reach and places aren't nameable |

The calm council debated the options (spec 011 `research.md`).
It agreed on one page, compact rows and an order switch, and split on how to get through a long shelf.
The owner chose the scrubber after trying all three in the preview.

## Decision

- `/` is the Library. `/library` redirects there with its tab.
- Reading shows bar-only rows, three then "N more". Story so far stays in the reader.
- Books has a Recent · Title · Author order and a grid or list view, both remembered per device.
- A scrubber rail and a corner back-to-top button get through a long shelf.
- Read next sits folded at the top of Books, with no reason lines. More like this keeps its reasons.
- A tab with nothing in it isn't shown. The update icon shows only within 7 days of an update.

## Challenger

**Strongest case against:** the current book loses its large cover and Continue reading button, so picking up where you left off is a smaller target.
The Reading rows answer it: the most recent book is still first, and the whole row is the link.

## Consequences

- DR-0002's Home direction and DESIGN.md's Book Leads Rule give way to this.
- DR-0003: Read next is no longer shown on Home with reasons. It lives folded in Books, title and author only.
- `CurrentBook`, `LedgerRow`, `WritersRow` and `LetterRail` are removed.
