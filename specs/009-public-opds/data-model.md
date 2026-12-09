# Data model: Public OPDS catalogue

No new tables, no migration. The feed reads what spec 003 and spec 008 already store.

## Read from D1

| Table | Columns used | For |
|---|---|---|
| `catalog` | `sha256`, `committed_at`, `book_count` | cache keys, ETags, each feed's `updated` |
| `book` | `id`, `metadata` (the `Book` JSON), `cover_sha256`, `updated_at`, `is_news = 0` | entries, lists by author, genre, collection |
| `book_file` | `book_id`, `format`, `sha256`, `size` | acquisition links; books with no row are left out |

Lists over every book use SQLite JSON functions in D1 (research R1), for example authors from
`json_each(book.metadata, '$.authors')`, genres from `'$.genres'`, collections from
`'$.collections'` and `'$.collection'`.

## In memory (the Worker)

- **Feed settings** (FR-010): the library's name, tagline and address-independent links, from the
  deployment's vars (`LIBRARY_NAME`, `LIBRARY_TAGLINE`), read with `infoFromVars`.
- **Search index** (research R3): a MiniSearch index of id, title, authors and tags, kept per
  isolate with the catalogue SHA it was built from; rebuilt when the SHA changes.

## Derived entities

- **Feed page**: kind (navigation or acquisition), path, page number, total, entries, links.
- **Book entry**: the `Book` plus its files and cover SHA, and its `sourceInfo` credit (spec 008
  FR-012).
- **Section**: newest, an author, a genre, a collection, or a search, each a path in
  `contracts/opds.md`.

## Rules from the spec

- A book with no stored file is in no feed.
- Genres and collections are the library's own (Calibre), never AI suggestions (`genre_suggestion`
  isn't read).
- Taken-down books leave with the next upload, because they leave `book` (spec 008).
- Nothing is written. The feed has no write path (FR-003).
