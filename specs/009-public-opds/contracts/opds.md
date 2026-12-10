# Contract: the public OPDS feed

OPDS 1.2 ([spec](https://specs.opds.io/opds-1.2)), served by each public library under its own
address. No sign-in, no cookies, read-only (FR-001 to FR-003). On the private library every path
below answers 404 (FR-012).

## Media types

| Document | Content-Type |
|---|---|
| Navigation feed | `application/atom+xml;profile=opds-catalog;kind=navigation;charset=utf-8` |
| Acquisition feed | `application/atom+xml;profile=opds-catalog;kind=acquisition;charset=utf-8` |
| OpenSearch description | `application/opensearchdescription+xml;charset=utf-8` |

## Paths

All `GET` (and `HEAD`). `page` counts from 1; a page past the end is an empty feed, not an error.

| Path | Kind | Holds |
|---|---|---|
| `/opds` | navigation | the start: Newest, Authors, Genres, Collections (each only when the library has some), and the search link |
| `/opds/new?page=` | acquisition | books, newest added first |
| `/opds/authors?page=` | navigation | authors by sort name, each with its book count |
| `/opds/authors/{id}?page=` | acquisition | one author's books, by title |
| `/opds/genres` | navigation | the library's Calibre genres, by name, with counts |
| `/opds/genres/{slug}?page=` | acquisition | a genre's books, by title |
| `/opds/collections` | navigation | the library's collections, by name, with counts |
| `/opds/collections/{slug}?page=` | acquisition | a collection's books, by title |
| `/opds/search?q=&page=` | acquisition | the site's search results (R3); an empty `q` is an empty feed |
| `/opds/opensearch.xml` | OpenSearch | the template `/opds/search?q={searchTerms}` |

`{id}` is the library's author id; `{slug}` is `shelfSlug(name)` from `packages/shared`, as the site's
shelf pages use. An unknown id or slug answers 404.

## Every feed

- `<feed xmlns="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/terms/" xmlns:opds="http://opds-spec.org/2010/catalog" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/">`
- `id`: `urn:longshelf:{library name slug}:{path and page}`; `title`; `updated` (the catalogue's
  `committed_at`); `author` with the library's name.
- The start feed's `subtitle` is the library's tagline (`LIBRARY_TAGLINE`), when set (FR-010).
- Links: `self`, `start` (`/opds`), `up` where there's a parent, `search`
  (`/opds/opensearch.xml`, type OpenSearch); on paged feeds `first`, `previous`, `next`, `last`, and
  `opensearch:totalResults`, `opensearch:itemsPerPage` (25).

## Navigation entries

`title`, `id`, `updated`, `content type="text"` (for example "12 books"), and one
`link rel="subsection"` to the acquisition feed, typed as an acquisition feed.

## Book entries (FR-007 to FR-009)

| Element | From |
|---|---|
| `title` | the book's title, with its subtitle after a colon |
| `id` | `urn:longshelf:{library}:book:{book id}` |
| `updated` | the book row's `updated_at` |
| `author` (one per author, in order) | `name`, and `uri` to `/opds/authors/{id}` |
| `dc:language` | the book's Calibre language (ISO 639-2), when set |
| `dc:issued` | the first year (spec 008 FR-052), when known; never the edition year (FR-054) |
| `summary type="text"` | the description, as plain text, first 1,000 characters |
| `category term label` | one per genre |
| `rights` | the source's licence, and its credit where it asks for one (`sourceInfo`, FR-009) |
| `content type="text"` | "From {source name}." with its credit, so apps that show only content still show it |
| `link rel="http://opds-spec.org/image"` | `/api/covers/{sha}?size=full`, `image/jpeg`, when there's a cover |
| `link rel="http://opds-spec.org/image/thumbnail"` | `/api/covers/{sha}`, `image/webp` |
| `link rel="alternate" type="text/html"` | the book's page on the site |
| `link rel="http://opds-spec.org/acquisition/open-access"` | one per stored format: `/api/files/{sha}?download={filename}`, its media type (`serve.ts` TYPES), `length` in bytes, and `title` naming the format ("EPUB", "Kobo EPUB (KEPUB)") |

A book with no stored file is left out of every feed (spec edge case).

## Caching (FR-013, R5)

- `cache-control: public, max-age=300`; `etag` is the catalogue's SHA plus the page; a matching
  `If-None-Match` answers `304`.
- Answers are kept in the Workers Cache API keyed by catalogue SHA and path.

## Errors

Plain text, `x-robots-tag: noindex, nofollow`, no library data: 404 for unknown paths, ids and slugs;
400 for a `page` that isn't a positive whole number.
