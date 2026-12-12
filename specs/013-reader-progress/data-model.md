# Data model: page-based reader progress

Nothing is stored on the server, and the saved place (spec 004) doesn't change. Only the setting is kept.

## Reader settings (`longshelf.reader.v1`, extended)

| Field | Type | Default | Notes |
|---|---|---|---|
| `placeNumber` | boolean | `false` | "Page or location while reading" (FR-014). Anything but `true` reads as `false`. |

Back to the defaults turns it off, like the rest.

## Place numbers (in memory, one per open book)

| Field | Meaning |
|---|---|
| `kind` | `page` or `location`. Chosen once when the book opens, and never mixed (FR-018). |
| `total` | Highest page number, or the number of locations. |
| `pages` | For `page` only: each listed page's label, its file, and its anchor, in book order. |

**Choosing the kind**: `page` if the print list passes the trust rule (research R8), else `location`.

## Place shown (worked out on each turn)

| State | When | Line |
|---|---|---|
| Location | `kind` is `location` | Location 412 of 1,340 |
| Page | label is a number | Page 212 of 358 |
| Roman or other label | label isn't a number | Page xii |
| Before the first listed page | nothing listed yet | Before page 3 |
| After the last listed page | a later file than the last listed page's | After page 358 |

- A location runs from 1 to the total. The book's last screen shows the total.
- Turns left: a whole number, or absent (FR-006).
- "Before page 3" isn't in the spec. It mirrors "After page 358", for covers and title pages that come
  before the first listed page.

## Way back (in memory)

After a jump from the Go to box: the exact place left, and its number. Cleared when used, replaced by the
next jump, and gone when the book closes.
