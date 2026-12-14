# Data model: A library people can find

One additive migration, `0008_findable.sql`. The private library gets it too and leaves it unused.

## writer_address

| Field | Meaning |
|---|---|
| `slug` (key) | The address: a name, or one of the old numbers |
| `author_id` | Calibre's number for the writer it leads to now |
| `name` | The writer's name when last seen |
| `current` | 1 for the writer's own address, 0 for one that leads to it |

**Rules**

- Exactly one current address for each writer in the library, so a writer's row with `current = 0` redirects to it.
- An address is never given to a different writer once used, even if its writer leaves the library.
- Old numbers are written once, on the first run.
- A writer no longer in the library: the row stays, and the address answers not found.

**After each upload**, when the first page is built, for every writer in the catalogue, first match wins:

1. Same number and name: nothing changes.
2. Same name, new number: update the number.
3. Same number, new name: add the new address as current, keep the old one as a redirect.
4. Otherwise a new writer: add an address, with `-2`, `-3` if it's taken.

Rule 2 comes before rule 3 because Calibre may give a deleted writer's number to someone new.

**Known gap.** If a writer leaves for good and someone new gets their number in the same upload, it looks like a
rename, and the old address leads to the new writer. Calibre reuses a number only when it was the highest one.

`writer_address_state` holds one row: the catalogue the addresses were last matched to. When it differs from the
current one, the next page brings the table up to date, so uploads need to know nothing about it. A writer who has
left keeps their address, with `gone:` before it in place of their number.

## author_detail.published

A new column: the writer's entry as it appears in the details document, after the owner's corrections. Written
whenever the details are published, including when the document itself hasn't changed, so existing
libraries fill it on the next run. Until then a writer's page shows its name, books and links only.

## Page

Built, cached, never stored in D1.

| Field | Meaning |
|---|---|
| `title`, `summary` | For the head and the preview |
| `path` | The address the page calls its own, without `?tab=` or `?sort=` |
| `image` | Cover or portrait, or none |
| `body` | The text and links, escaped |
| `listed` | Whether it may be listed when the library is open |
