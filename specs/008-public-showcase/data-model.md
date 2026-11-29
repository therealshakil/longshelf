# Data model: Public showcase library (spec 008)

Additive only. The private mirror's data doesn't change shape; it gains one table (the library
identity), which it fills on its next upload.

## Book source (Calibre identifiers → the catalogue)

Each showcase book carries its source as a Calibre identifier, written by the fill command with
`calibredb set_metadata --identifier` (principle 2):

| Identifier type | Value | Example |
|---|---|---|
| `standardebooks` | the book's path on standardebooks.org | `w-e-b-du-bois/the-souls-of-black-folk` |
| `gutenberg` | the Gutenberg ebook number | `202` |
| `docsouth` | collection and slug | `neh/brownbox` |

The CLI reads these beside `isbn` (spec 007) into the shared `Book` shape as
`source?: { kind: 'standardebooks' | 'gutenberg' | 'docsouth'; id: string }`. Anything else, or none,
leaves `source` unset; the private library's books have none.

The app maps `kind` to what the book page shows (FR-012), in one table in `packages/shared`:

| kind | Shown as | Link | Licence and credit |
|---|---|---|---|
| `standardebooks` | Standard Ebooks | `https://standardebooks.org/ebooks/<id>` | Public domain in the US; Standard Ebooks' own work under CC0 |
| `gutenberg` | Project Gutenberg | `https://www.gutenberg.org/ebooks/<id>` | Public domain in the US |
| `docsouth` | Documenting the American South | the Wayback link to `docsouth.unc.edu/<id>/` | CC BY 4.0, credit: the University Library at the University of North Carolina at Chapel Hill |

ASSUMPTION: Standard Ebooks dedicates its own production work to the public domain (CC0); checked
against its about page before the mock.

## Mirror identity (D1, migration `0007_mirror_identity.sql`)

```text
mirror_identity
  id            INTEGER PRIMARY KEY CHECK (id = 1)   -- one row
  library_id    TEXT NOT NULL                        -- Calibre's library_id (a UUID)
  library_name  TEXT                                 -- the folder name, for messages only
  first_seen_at TEXT NOT NULL
```

- Written by the first upload plan that finds no row.
- Every later plan must send the same `library_id`, or it's refused (409, FR-003a).
- The private mirror gets its row on its next upload, from the pinned personal library.
- Clearing it is a deliberate operator step (`wrangler d1 execute`), documented in DEPLOY.md, never
  done by the CLI.

## Upload target (CLI config)

```text
config.json
  targets:
    <name>:            -- e.g. "private", "showcase"
      url              -- the mirror's address
      clientId         -- its service token
      clientSecret
      library          -- the Calibre library folder; required
  (legacy flat keys url, clientId, clientSecret, library) → read as target "private"
```

Rules: a target with no `library` is refused. `longshelf library` with no `--target` uses
`private`, and only if it exists. The file stays mode 0600.

## Fill run (local, the showcase library only)

The fill keeps no state file: the showcase Calibre library is the state.

- **Done:** a book whose source identifier is already in the library is skipped. That makes a rerun
  safe and lets the owner's edits stand (FR-022).
- **In flight:** files are downloaded and converted in a temp folder, then added with one `calibredb
  add`. Nothing reaches Calibre half-made (FR-024).
- **Report:** added, skipped (already there), failed (with reason), as a table at the end.

Input row (from `docs/showcase/first-release.csv`): `batch, notable, author, title, lang, form,
source, region, url`. Only `batch = first` rows are filled; `later (scan)` rows wait for OCR.

## Deployment settings

| Setting | Private (`wrangler.jsonc`) | Showcase (`wrangler.showcase.jsonc`) |
|---|---|---|
| Build mode `LONGSHELF_LIBRARY` | `mirror` | `public` |
| `PUBLIC_READING` | not set | `"1"` |
| Route | `library.longshelf.app` | `diaspora.longshelf.org` |
| D1 / R2 | `longshelf` / `longshelf` | `longshelf-diaspora` / `longshelf-diaspora` |
| AI binding | yes | none |
| Lookups Worker | yes | none |
| Library name and line (FR-013, set with the mocks) | n/a | `LIBRARY_NAME`, `LIBRARY_TAGLINE`, `TAKEDOWN_CONTACT` vars |
