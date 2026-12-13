# Research: Saved bookmarks and cross-reader sync

2026-12-13, before spec 015.

This note answers two questions:
how to implement saved bookmarks in Longshelf,
and how bookmarks can sync between Calibre, Kobo, KOReader, other readers, and the web app.
It focuses on plain bookmarks first,
and checks whether highlights and notes can share the same model later.

## R1. Why bookmarks differ from reading progress

Reading progress (spec 004 and spec 005) is one mutable pointer per book and device.
The latest timestamp wins.

Saved bookmarks are a set of items per book.
A reader adds, removes, and occasionally renames them across offline devices.
Syncing a set needs two things progress does not:
a stable client-generated ID per bookmark,
and a deletion tombstone (`deleted_at`) so a bookmark deleted on one device does not come back on the next sync.

## R2. One model for bookmarks, highlights and notes

Every major reader stores bookmarks, highlights and notes in one table or file:
Calibre's `annotations` table,
Kobo's `Bookmark` table,
KOReader's `annotations` list,
Thorium's `.annotation` JSON,
and Apple Books' `AEAnnotation` database.

A plain bookmark is an annotation with a point location (or the start of the visible screen),
no highlight colour,
an auto-captured text excerpt for display and fallback matching,
and an optional short label.

Storing bookmarks in one unified `annotations` table with a `kind` column (`bookmark`, later `highlight` and `note`) replaces the placeholder `highlights` table in [DESIGN.md](../../docs/DESIGN.md).
Highlights and notes later reuse the same table, sync endpoint, offline outbox, and locator logic.

## R3. The locator problem across readers

Reflowable books have no shared page numbers.
Each reader points inside an EPUB or KEPUB with its own coordinate format.

| Reader | Native locator | Compatible with EPUB CFI? |
|---|---|---|
| Longshelf web (foliate-js) | Standard EPUB CFI | Native |
| Calibre E-book viewer | Calibre CFI dialect + `spine_name` | Close; needs translation |
| Kobo Nickel (KEPUB) | `ContentID` + `span#kobo.X.Y` + offset | No; KEPUB spans only |
| Kobo Nickel (EPUB) | `ContentID` + `#point(/1/4/...)` | No; Adobe RMSDK format |
| KOReader | crengine XPointer (`DocFragment[N]`) | Convertible via XHTML walk |
| Readest | Standard EPUB CFI | Native (same engine) |
| Thorium (Readium) | EPUB CFI + Readium Locator | Native |
| Apple Books | Standard EPUB CFI | Native (sync is closed) |
| Moon+ Reader | Chapter index + character offset | No |
| Kindle | 128-byte Location + page number | No |

Four details matter in practice:

- **Calibre's CFI dialect** omits the standard `/6/` package-spine prefix and `!` indirection in some fields (for example `epubcfi(/16/2/4/6/1:22)` instead of `epubcfi(/6/16!/4/2/4/6/1:22)`).
  Highlights also store `spine_index`, `spine_name`, `start_cfi` and `end_cfi` relative to the spine document.
- **Kobo KEPUB spans** (`span#kobo.3.1`) only exist in the KEPUB file sent to the device.
  As noted in [DESIGN.md](../../docs/DESIGN.md), exact Kobo conversion only works if the Calibre library keeps the exact KEPUB that Kobo holds,
  and Longshelf reads that same KEPUB.
- **KOReader XPointers** look like `/body/DocFragment[2]/body/div[1]/p[4]/text()[1].64`,
  where `DocFragment[N]` is the 1-based spine index.
  Existing libraries such as `@prose-reader/koreader` prove this converts to and from EPUB CFI by walking the spine XHTML.
- **Text excerpts bridge formats.**
  Saving the first 60 to 120 characters at the bookmarked spot (the W3C Web Annotation `TextQuoteSelector` idea) serves two jobs at once:
  it gives the Contents bookmark list a readable line,
  and it lets a reader re-anchor a bookmark inside a chapter (`href` + text search) when the file was converted between EPUB and KEPUB or when DOM paths do not match.

### Recommended locator bundle

Follow the pattern already in [places.ts](../../apps/web/src/lib/reader/places.ts) and [DESIGN.md](../../docs/DESIGN.md):

1. **Exact web anchor:** `cfi` (standard EPUB CFI) paired with `file_sha256`.
   Use `cfi` only when the open file matches `file_sha256`.
2. **Cross-format fallback:** `href`, `chapter_label`, `fraction` (0 to 1 in chapter), `percent` (0 to 100 in book), and `quote` (short text snippet at the spot).
   When the file differs or the bookmark came from another reader without a CFI, resolve `href` + `quote` first, then `href` + `fraction`, then `percent`.
3. **Lossless device round-trip:** `source` (`web`, `calibre`, `kobo`, `koreader`), `source_ref` (device's own ID, such as Kobo's `BookmarkID`), and `native_location` (JSON stored verbatim).
   A bookmark that started on a device goes back to that device with its original locator untouched.

## R4. Reader-by-reader sync feasibility

### Longshelf web (private and public)

- **Private library:** D1 table plus browser `localStorage` and a lightweight outbox, matching spec 004 ([outbox.ts](../../apps/web/src/lib/reader/outbox.ts)).
  `GET /api/bookmarks` returns all rows (or rows changed since a timestamp);
  `PUT /api/bookmarks` upserts by UUID where `updated_at` is newer.
  Offline create and delete work with no extra dependency.
- **Public library (`diaspora.longshelf.org`):** same reader UI and `localStorage` store, with network sync off.
  Visitors keep bookmarks in their browser, matching [PRODUCT.md](../../PRODUCT.md).
- **Web reader integration:** `foliate-js` already emits `loc.cfi` and `loc.range` on every relocate (`Reader.svelte`),
  and `place-numbers.ts` already extracts clean text snippets at a spot.
  Tapping the Bookmark button checks whether an active bookmark falls inside the visible screen range:
  if yes, tombstone it; if no, create one at the start of the visible range.

### Calibre E-book viewer

- **Where bookmarks live:** the `annotations` table in `metadata.db` (`annot_type` is `bookmark`, `highlight` or `note`; `annot_data` holds JSON with `pos_type: "epubcfi"`, `pos`, `title`, `timestamp`).
- **Reading:** `longshelf` CLI already opens `metadata.db` read-only via `node:sqlite`, so reading `annotations` adds no moving parts.
- **Writing (Principle 2 safe):** Calibre ships an official CLI command, [`calibredb annotations`](https://manual.calibre-ebook.com/generated/en/calibredb.html#annotations), with `list`, `export`, `import BOOK_ID FORMAT FILE`, and `remove`.
  It works against a local library or a running Content Server (`--library-path`).
  `import` merges automatically: highlights match by UUID, bookmarks match by `title`, and the newer timestamp wins.
- **Gotchas:**
  - Matching bookmarks by `title` means renaming a bookmark on one side can duplicate it unless titles stay stable or deletes are pushed with `calibredb annotations remove`.
  - Calibre's optional setting to embed copies inside `META-INF/calibre_bookmarks.txt` mutates the EPUB file and changes `file_sha256`, which triggers unnecessary re-uploads.
    Keep that setting off and rely on `metadata.db`.
  - Calibre's CFI dialect must be translated to and from standard EPUB CFI on import/export.

### Stock Kobo (Nickel)

- **Layer 1 (Kobo Utilities / Annotations plugin) cannot sync bookmarks.**
  Kobo Utilities syncs reading progress columns only; its annotation copy is manual and one-way.
  The Calibre Annotations plugin pulls highlights one-way into a custom column as text and never writes back to Kobo.
- **Layer 2 (direct USB read/write of `.kobo/KoboReader.sqlite`):**
  Kobo stores page bookmarks in the `Bookmark` table with `Type = 'dogear'` (highlights use `'highlight'`, notes use `'note'`),
  alongside `BookmarkID`, `VolumeID`, `ContentID`, `StartContainerPath`, `StartOffset`, `Text`, `Annotation`, `DateCreated`, `DateModified`, and `Hidden`.
  `VolumeID` joins to Calibre's `uuid` through `/.metadata.calibre` on the device.
  - **Kobo to web (read-only USB):** low risk and very practical.
    Read `Bookmark` rows when the Kobo is plugged in, resolve `ContentID` + `StartContainerPath` against the Calibre book file to build a CFI and `quote`, and push to Longshelf.
  - **Web to Kobo (writing `KoboReader.sqlite`):** feasible only when the library holds the same KEPUB file that sits on the Kobo (so Longshelf can look up the target `span#kobo.X.Y`).
    Writing to Kobo's live database carries firmware-schema risk and must always take a backup first.
- **Layer 3 (Kobo wireless sync protocol):**
  Kobo's cloud API has an annotations endpoint (`/v3/content/.../annotations`),
  but emulating Kobo's sync service requires ~30 stubbed or proxied store endpoints, device auth, sync tokens, and pre-built KEPUB delivery.
  Self-hosted servers (Calibre-Web, Kavita) have also hit bugs where unexpected sync responses wipe local Kobo annotations.
  Too much surface to maintain for bookmarks.

### KOReader (on Kobo or Android)

- **Native `kosync` does not sync bookmarks.**
  The official `kosync` protocol only carries current reading progress (`PUT /syncs/progress`).
- **Where bookmarks live:** `<book>.sdr/metadata.epub.lua` sidecar files in the `annotations` table (chapter, `datetime`, `text`, `note`, `drawer`, and `pos0`/`pos1` crengine XPointers).
- **Two viable sync paths:**
  - **USB / folder sync (no KOReader plugin):** when Kobo is mounted over USB, or when `.sdr` folders sync to the desktop via Syncthing or WebDAV, `longshelf` CLI reads and merges the Lua table and translates XPointer to and from EPUB CFI.
  - **Direct Wi-Fi:** requires a small custom KOReader Lua plugin calling Longshelf's `/api/bookmarks` (or adopting a community plugin like AnnotationSync).
    That adds a new auth path outside Cloudflare Access, the same problem parked in the private OPDS spike ([PLAN.md](../../docs/PLAN.md)).

### Other readers

| Reader | Best path | Two-way sync realistic? |
|---|---|---|
| Readest | Shares `foliate-js` and standard EPUB CFI; supports WebDAV/S3 sync and Markdown export | Import/export yes; live sync needs WebDAV/bridge |
| Thorium (Readium) | Open `.annotation` JSON-LD (Readium Web Annotation / W3C blueprint) with EPUB CFI | File import/export yes; no built-in sync server |
| Apple Books | Standard EPUB CFI in macOS `AEAnnotation` SQLite; iCloud sync is closed | One-way read on macOS only |
| Moon+ Reader | Proprietary `.an` files on Dropbox/Drive/WebDAV; chapter + char offsets | Only via custom parser and text-quote matching |
| Kindle | Closed Whispersync; USB `My Clippings.txt` has no DOM locator and no text for plain bookmarks | One-way rough export at best; not worth building |

No open network protocol exists for syncing bookmarks across arbitrary readers.
OPDS is catalogue-only.
Readium Web Annotation (`.annotation` JSON-LD, based on the [W3C Web Annotation Data Model](https://www.w3.org/TR/annotation-model/)) is the closest thing to an open interchange format,
making it a clean choice if Longshelf later adds manual export/import.

## R5. Proposed data model (D1)

One table, additive migration, matching the style of `0005_reading_place.sql`:

```sql
CREATE TABLE annotations (
	id TEXT PRIMARY KEY,              -- UUID v4, generated by creator
	book_id TEXT NOT NULL,            -- Calibre UUID, no FK (outlives book removal)
	kind TEXT NOT NULL,               -- 'bookmark' | 'highlight' | 'note'
	cfi TEXT,                         -- Standard EPUB CFI (point or range)
	file_sha256 TEXT,                 -- File the CFI belongs to
	href TEXT NOT NULL,               -- Spine item href
	chapter_label TEXT NOT NULL,      -- Display chapter title
	fraction REAL NOT NULL,           -- 0..1 within chapter
	percent REAL NOT NULL,            -- 0..100 through book
	quote TEXT NOT NULL DEFAULT '',   -- Excerpt on screen (or highlighted text)
	note TEXT NOT NULL DEFAULT '',    -- Optional bookmark label or highlight note
	color TEXT,                       -- NULL for bookmarks; style key for highlights
	source TEXT NOT NULL,             -- 'web' | 'calibre' | 'kobo' | 'koreader'
	source_ref TEXT,                  -- External ID (e.g. Kobo BookmarkID)
	native_location TEXT,             -- Verbatim JSON for lossless round-trip
	created_at TEXT NOT NULL,
	updated_at TEXT NOT NULL,
	deleted_at TEXT                   -- NULL while active; ISO timestamp when removed
);

CREATE INDEX idx_annotations_book ON annotations (book_id, updated_at);
```

- **Merge rule:** Last-Write-Wins per `id` using `updated_at` (with the same `MAX_CLOCK_LEAD_MS` server clamp as `progress.ts`).
- **Deduplication across devices:** When importing from Calibre, Kobo, or KOReader without a shared UUID, match on `(book_id, source, source_ref)` first, then fall back to same chapter + matching `cfi` or `quote`.
- **Size and cost:** Even 5,000 bookmarks across 700 books is well under 2 MB in D1 and a single small JSON response on sync.

## R6. Recommended rollout (by Longshelf's layers)

This respects every Longshelf principle: few moving parts, Calibre as source of truth, device-agnostic core, no new runtime dependency for the MVP.

1. **Layer 0 (Spec 015 MVP): Web bookmarks everywhere.**
   - Wire the existing Bookmark button in `ReaderChrome.svelte` and add the Bookmarks section to Contents (deferred from spec 013).
   - Store locally in `localStorage` on both private and public libraries.
   - On the private library, sync via `GET/PUT /api/annotations` into the unified `annotations` table in D1, using the same offline outbox pattern as spec 004.
   - Ship with `kind = 'bookmark'` only; highlights and notes drop into the same schema later with zero migration pain.
2. **Layer 1 (CLI extension, pairs with Spec 005): Calibre viewer two-way sync.**
   - Read Calibre's `metadata.db` `annotations` table in `longshelf` CLI.
   - Write back via `calibredb annotations import` and `remove` (no direct writes to `metadata.db`).
   - Add a small, fixture-tested Calibre-CFI to standard-CFI translator, falling back to `href` + `quote`.
3. **Layer 2 (Optional USB adapter): Kobo Nickel and KOReader.**
   - **Phase 2a (read-only, safe):** import Kobo `Bookmark` (`Type = 'dogear'`, plus highlights when ready) from `.kobo/KoboReader.sqlite` and KOReader `.sdr/metadata.epub.lua` on USB connect.
   - **Phase 2b (write-back, opt-in):** write bookmarks back to `KoboReader.sqlite` (requiring library KEPUB parity and an automatic DB backup) and to `.sdr/metadata.epub.lua`.
4. **Interchange (optional, later):** Export/import in Readium `.annotation` JSON format so Thorium and Readest users have an open escape hatch without Longshelf maintaining per-app cloud bridges.
5. **Skip:** Layer 3 Kobo wireless sync proxy, Kindle write-back, Apple Books sync, and Moon+ custom bridges.

## R7. Spikes and open questions before locking Spec 015

Manual checks to run before writing the CLI sync (Layer 1/2):

- Verify exact `calibredb annotations import` and `remove` behaviour on the owner's installed Calibre version, especially while the Calibre GUI is open (same check as Spec 005).
- Inspect two real `annot_data` JSON rows from Calibre's `metadata.db` (one `bookmark`, one `highlight`) to lock down the exact Calibre-CFI translation rules.
- Inspect real `Bookmark` rows on the Libra 2 (`KoboReader.sqlite`) after creating one dog-ear bookmark in a KEPUB and one in a plain EPUB: confirm exact `Type`, `StartContainerPath`, `Hidden`, and timestamp timezone format.
- Confirm whether Calibre sends a library KEPUB to the Kobo byte-identical (already on the Spec 005 spike list in [PLAN.md](../../docs/PLAN.md)).

Product questions for Spec 015 (web MVP):

- **Multiple bookmarks on one screen:** if font resizing puts two bookmarks on the same visible page, should tapping the Bookmark button remove the nearest one, remove all on screen, or open Contents?
- **Bookmark labels:** should a bookmark just save silently with chapter + page/location + opening words (zero friction), with an optional rename inside Contents, or prompt for a label?
- **Public library:** confirm bookmarks stay local to the visitor's browser on `diaspora.longshelf.org`, with no sync UI shown.

## R8. Council (2026-12-13)

Two rounds, five seats, two model families (no fallbacks).
Contrarian: `claude` / `claude-opus-5-5` (`claude/Anthropic`).
Executor: `claude` / `claude-sonnet-5-5` (`claude/Anthropic`).
First-principles: `agy` / `pro` (`agy/Google`).
Subtractor and ND/User: `agy` / `flash` (`agy/Google`).

**Where the lenses landed:**

- **Contrarian:** ship bookmarks rather than an annotation platform, drop speculative columns (`note`, `color`, `source_ref`, `native_location`), match visible screen range rather than CFI equality, add quiet undo and a device-only notice on public mode, and settle LWW clock skew explicitly.
- **Executor:** ship `localStorage` first and D1 sync second using dirty timestamps (`updated_at > syncedAt`), defer unused columns, gate on a phone font-size and orientation reload test, label approximate fallback jumps, and add quiet undo.
- **First-principles:** keep Layer 0 to bookmarks only (keeping `percent` separate from chapter `fraction`), ship local storage first then private sync, match by visible range, and keep long bookmark lists from burying Chapters.
- **Subtractor:** defer unused columns (`note`, `color`, `source`, `source_ref`, `native_location`), skip a separate outbox queue, keep a polite screen-reader announcement on the silent toggle, and collapse long bookmark lists above Chapters.
- **ND/User:** keep the one-tap silent toggle and Back behaviour, add quiet inline undo on Contents per-row remove via `deleted_at` to guard against touch mis-taps, verify visible-range matching across font changes, and note device-only storage in public mode.

**Key findings to fold in when Spec 015 is picked up:**

- **Trim speculative columns in Layer 0:** keep the table named `annotations` with `kind = 'bookmark'`, and defer `note`, `color`, `source`, `source_ref` and `native_location` to additive `ALTER TABLE ... ADD COLUMN` migrations when highlights or Layer 1/2 ship.
- **Visible-range matching, not CFI string equality:** font or orientation changes shift a screen's opening CFI; "already bookmarked" must test whether any active bookmark falls inside the visible screen range.
- **Quiet inline Undo in Contents:** per-row remove next to a jump row invites touch mis-taps; reuse `deleted_at` for an inline undo state with no confirmation modal.
- **Long bookmark lists on phones:** cap or collapse Bookmarks above Chapters once a book has many bookmarks so Chapters stay reachable.
- **Public honesty and accessibility:** add a quiet "Bookmarks stay on this device" note in public Contents, announce the silent toggle politely to screen readers, and label approximate `percent`-fallback jumps.
- **Two-step build order:** verify `localStorage` bookmarks on a real phone first, then layer D1 sync using the existing `outbox.ts` dirty-timestamp pattern.

**Verify-queue before building:**

- Whether `foliate-js`'s `epubcfi.compare` handles point-in-range checks reliably across paginated and scroll modes.
- Safari's 7-day script-writable storage eviction rule for non-installed websites vs installed PWAs on `diaspora.longshelf.org`.
- WCAG 4.1.3 requirements for toggle buttons (`aria-pressed` vs `aria-live="polite"`).
- WCAG 2.5.8 target spacing between a Contents bookmark jump row and its remove button at 320px and 360px.

**Owner decision (2026-12-13):** save research and council findings, park Spec 015 for now, and hide the non-functional Bookmark button in the reader until it is picked up.
