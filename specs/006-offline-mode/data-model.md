# Data model: Offline mode (spec 006)

No new storage and no server changes. Everything below lives in the browser and builds on spec 004's [client storage contract](../004-reading/contracts/client-storage.md).

## Download entry (unchanged, spec 004)

One cached file in `books-v1`: `bookId`, `title`, `format`, `size`, `savedAt`, `fileUrl`. The cached response's headers are the index.

Status for a book: `none`, `downloaded`, or `update` (a newer file is in the library).

## Download control state (new, in the component)

| State | Shown as | Accessible name |
|---|---|---|
| `none`, online | outline arrow | "Download {title}, {size}" |
| downloading | ring at the progress percent, stop square | "Downloading {title}, {n}%. Tap to stop" |
| `downloaded` | filled tick | "On this device. Options" |
| `update` | filled tick with accent dot | "On this device. A newer copy is ready. Options" |
| `none`, offline | unavailable cloud mark | "Download when you're online" |
| failed (`no-space`, `failed`, `offline`) | outline arrow, plus one message line | as `none` |

Transitions: `none` → downloading → `downloaded`; downloading → `none` (stopped or failed, nothing kept); `downloaded` → `none` (Remove from this device); `update` → downloading → `downloaded` (old copy removed only after the new one is stored, spec 004 FR-007).

## Downloaded list item (derived)

Built in the browser for the Downloaded tab:

- the download entry;
- the catalogue book for `bookId`, when it is still in the library (else title from the entry, no author);
- `lastReadAt`: the latest `readAt` among the book's positions, or none.

Order: books with `lastReadAt`, newest first; then the rest by `savedAt`, newest first.

Summary line: count of items, and the sum of their `size`.

## Connection state (new)

`offline: boolean`, true when the browser reports no connection or the catalogue in use came from the saved copy because the network didn't answer. Written by the root layout, read by tiles, rows and the Download control.

## Away (derived, per book)

`away = offline and the book is not on this device`. Drives the faded cover and the "Needs a connection" line.

## Cover stand-in (derived, per book)

- `title`, `author` (first author, or none);
- `initial`: the first letter of the title after a leading "The ", "A " or "An " (case-insensitive), upper case; the first character of the title if nothing is left.
