# Contract: CLI targets and the fill command (spec 008)

Extends [spec 003's CLI contract](../../003-library-mirror/contracts/cli.md).

## Targets

```text
longshelf library [--target <name>] [--dry-run] [--yes]
longshelf config set [--target <name>] <url|client-id|client-secret|library> <value>
longshelf config show [--target <name>]
longshelf targets
```

- `--target` defaults to `private`. Today's flat config is read as `private`, so existing use is
  unchanged.
- A target without `library` stops with: "Target \"showcase\" has no library. Set one with:
  longshelf config set --target showcase library <folder>". Calibre's last-opened library is never
  used.
- `--library <folder>` still works as an explicit override of the target's library (the e2e tests
  and preview seeding use it). What's gone is the silent fallback to Calibre's last-opened library.
  (Changed while building, 2026-11-29.)
- The upload sends the library's `library_id` and folder name (see
  [gate-and-ingest.md](gate-and-ingest.md)). A refusal exits with code 5 and the server's message.
- `longshelf targets` lists each target's name, address and library folder, secrets masked.

## Fill

```text
longshelf fill --library <folder> --list <csv> [--only <source>] [--dry-run]
```

- Writes only to the folder given; refuses to run if that folder is the `library` of the `private`
  target, or holds no `metadata.db` and isn't empty (a new, empty folder is created as a library).
- Refuses to write while Calibre has that library open: "Calibre has this library open. Close it, or
  switch Calibre to another library, then run again." (Calibre's own lock, as `calibredb` reports.)
- Reads rows with `batch = first`. For each, in list order, one at a time:
  - **skip** if a book with that source identifier exists;
  - **fetch**: Standard Ebooks EPUB from the book's download link; Gutenberg EPUB from a mirror
    (research R9); DocSouth TEI from the saved ZIPs, plus illustrations and cover from the Wayback
    Machine;
  - **convert** (DocSouth only): TEI → XHTML (corrections applied, credit as a colophon) →
    `ebook-convert` → EPUB 3 with the original cover;
  - **add** with `calibredb add`, then set the source identifier, language and tags;
  - **pause** 2 seconds before the next network request (ASSUMPTION: gentle enough; no source
    publishes a rate).
- `--only standardebooks|gutenberg|docsouth` limits a run to one source (useful when one is down).
- `--dry-run` lists what would be fetched and added, and fetches nothing.
- Ends with a report: added, skipped, failed (with reason), and the library's book count. Exit code 0
  if nothing failed, 6 if some books failed (they're picked up next run).
- Ctrl-C finishes the book in hand or drops it whole; nothing half-added remains.

## Exit codes (additions to 0–4 in `report.ts`)

| Code | Meaning |
|---|---|
| 5 | The mirror refused this library (identity mismatch) |
| 6 | Fill finished with some books not added |
