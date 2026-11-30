# Plan

Work is done as Spec Kit features in `specs/NNN-name/` (spec, plan, tasks). This file is the index
and the spike log. Each phase's checklist below is the starting scope for its spec; once the spec
exists, its `tasks.md` is the source of truth and the list here is not updated.

## Specs
| # | Feature | Depends on | Status |
|---|---|---|---|
| 001 | [Visual design](../specs/001-visual-design/spec.md): calm, ND-friendly design system + per-element design pages | calm-ds constitution | MVP built (US1+US2); US4 superseded by 002 |
| 002 | [Redesigned screens and AI features](../specs/002-redesign-and-ai/spec.md) (DR-0002, DR-0003) | 001 | Built and design signed off 2026-11-23 on sample data. Not deployed. Story so far (T053) and AI search (T061–T063) are parked; plain search shipped instead (DR-0008) |
| 003 | [Library mirror](../specs/003-library-mirror/spec.md) (Phase 1 below) | 002 | Done 2026-11-25. Deployed 2026-11-24; the owner's 670 books are online at library.longshelf.app |
| 004 | [Reading offline and across devices](../specs/004-reading/spec.md) (Phase 2) | 003 | Merged 2026-11-27, approved by the owner 2026-11-28. FR-009 revised 2026-11-27: the most recently read place wins, places further on are offered once. Deployed 2026-11-29 (version 09b717e6); access probe passes. Owner approved the device check 2026-11-29 (SC-001, SC-002). Done |
| 005 | Device progress (Phase 3) | 004, spike | not started |
| 006 | [Offline mode](../specs/006-offline-mode/spec.md): quieter Download, Downloaded tab, offline marking, cover stand-in | 004 | Design approved 2026-11-28 (`design-mocks/offline-mode.html`). Spec locked 2026-11-28; built 2026-11-28 on `006-offline-mode`. Finish review 2026-11-29: ship; DESIGN.md recorded. Owner checked it on the phone preview and approved; merged to main 2026-11-29 (PR #3). Deployed 2026-11-29 (version 09b717e6) |
| 007 | [Richer library data from Open Library](../specs/007-open-library/spec.md) | 003 | Locked 2026-11-27, amended 2026-11-28 (title and author fallback, SC-001 50%). DR-0014 accepted. Built 2026-11-29 on `006-open-library` (PR #4), 35 of 36 [tasks](../specs/007-open-library/tasks.md); renumbered from 006 after offline mode took that number. Deployed 2026-11-29; first fill done 2026-11-30: 54% of authors with details, hand check passed (JOURNAL). Left: SC-004 on the next new book (T036) |

## Spike (manual, on the desktop with the Kobo; record findings here)
- [ ] Install Kobo Utilities, configure columns, confirm store and restore round-trip a position.
- [ ] Can restore run automatically on connect, or is it a menu click?
- [ ] Hand-edit the location column to a chapter start, restore, confirm the Kobo opens there.
- [ ] How does `calibredb set_custom` behave with the Calibre GUI open?
- [ ] Add KEPUB as a library format for one book, send it, and check whether the file on the device is
      byte-identical to the library copy (if so, exact web -> Kobo positions are possible).
- [ ] Note the exact column names and the format of the location value for a KEPUB and a plain EPUB.
- [ ] Does the last-read column hold the Kobo's own last-read time, or the time of the USB sync? Is the
      Libra's clock right when it's rarely on wifi? Spec 004 FR-009 opens at the most recently read
      place; if Kobo times can't be trusted, Kobo places become offer-only (calm council, 2026-11-27).

## Spike: OPDS (parked 2026-11-24: future nice-to-have, to be specced another time)
Nothing below has been tested. Pick it up from the first unchecked item.

Question: could an OPDS feed served by the Worker replace USB for getting books onto the e-reader, and
does KOReader's own progress sync change the plan for spec 005?

Desk findings so far:
- OPDS is a one-way catalogue: the reader browses and downloads, nothing comes back. Clients named:
  KOReader, Thorium, Moon+ Reader, Librera. Servers named: the Calibre content server (`/opds`),
  Calibre-Web, Kavita, Komga, COPS. ([The Open Shelf, 2026-09-23][os]; the author promotes their own
  app, BookShelves, so treat the setup advice as one user's view.)
- Stock Kobo firmware has no OPDS client, so the Libra 2 would need KOReader installed alongside
  Nickel. That conflicts with DESIGN.md's "stock firmware" assumption, so it is the owner's call. ([os])
- KOReader's OPDS form takes a username and password and sends them as HTTP Basic auth
  ([Booklore docs][bl]; [Standard Ebooks][se]). It cannot send Cloudflare Access service-token headers
  (`CF-Access-Client-Id`/`-Secret`, [Cloudflare][cf]). So the feed needs a path outside Access with its
  own Basic auth. ASSUMPTION: an Access Bypass policy on a path-scoped app does this; check the docs.
- KOReader also has its own progress sync ("kosync"): `PUT /syncs/progress`,
  `GET /syncs/progress/{document}`, with the book identified by a partial MD5 of the file and the
  position stored as a percentage plus a KOReader position string ([koreader-sync-server][ks];
  [korrosync][kr]). A Worker could serve this API too. It would be layer 1b: sync over Wi-Fi with no
  USB and no Calibre running. KOReader positions are not EPUB CFIs, so moving between the web reader and
  the device would be accurate to the chapter or percentage.

[os]: https://medium.com/@theopenshelf/i-havent-plugged-my-e-reader-into-a-computer-in-months-opds-is-why-485f8fb405aa
[bl]: https://booklore-app.github.io/booklore-docs/docs/integration/opds
[se]: https://standardebooks.org/help/how-to-add-an-opds-feed-to-your-ereader
[cf]: https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/
[ks]: https://www.github.com/koreader/koreader-sync-server
[kr]: https://docs.rs/crate/korrosync/latest

To check:
- [ ] Owner: is running KOReader on the Libra 2 acceptable? If not, OPDS only helps phone and desktop apps.
- [ ] Throwaway OPDS 1.2 feed (Atom) from local Calibre mode; browse and download it in a desktop client.
- [ ] KOReader on the device: Basic auth, covers, search, and download of EPUB and KEPUB from the feed.
- [ ] Confirm an Access Bypass path plus Worker-side Basic auth (or another way past Access for the feed).
- [ ] kosync: confirm the routes and auth in the official server's `config/routes.lua`; how the partial
      MD5 is computed, so the Worker can match a device book to a Calibre book; the position string format.
- [ ] Outcome: a DR on whether OPDS and/or kosync enter specs 003 and 005.

## Spike log: spec 003 T003 (deployed Worker, 2026-11-24)

Measured on `longshelf.<account>.workers.dev` with `wrangler tail` CPU times. The catalogue was a
licence-free synthetic one: 670 records, 1.2 MB.

- **(b) Images binding on workers.dev:** works. One 400 px WebP thumbnail came out at 138 KB, so
  set a quality option in T015.
- **(c) CPU:**
  - Parsing the catalogue took 8 ms warm and 19 ms cold.
  - Read next over 640 books took 20–24 ms warm and 59 ms cold, over the Free plan's 10 ms
    (research R9). Cloudflare didn't stop those requests, but that isn't something to rely on.
  - **Owner ruling:** Read next and More like this run in the browser on the catalogue it
    already holds. The server returns only stored matches and dismissals. Cost stays $0. This
    changes T027.
- **(a) Access identity:** `platform.ctx.access` isn't exposed through SvelteKit's adapter, so
  the Worker uses the `Cf-Access-Jwt-Assertion` header (research R5 fallback).
  - The owner's browser token carries `email`.
  - The service token's token carries `common_name`, equal to the Client ID, and no email.
  - Both have `type: app` and the app's `aud`.
  - Access needed a **Service Auth** policy that includes the token. Without it, the token was
    redirected to sign-in like an anonymous request.
  - The library is served at `library.longshelf.app` only, with workers.dev off.

## Spike log: spec 004 T001 (browser storage, 2026-11-25)

- **(a) `cache.put` with a body that errors after 1 MB:**
  - **Chromium 1254:** `put` rejects with `NetworkError`; no entry, no keys. A full 2 MB body stores 2,000,000 bytes. **Safe: R1 holds.**
  - **Firefox (Playwright fallback build):** would not launch on this OS in 150 s. Not tested.
  - **WebKit 2388** (after the owner installed `libavif16`): `put` rejects with `TypeError`; no entry, no keys. Full body stores. **Safe.** `persist()` false on a fresh origin; quota about 1 GB.
  - Design guard either way: the download is aborted on timeout or offline, and the stored size is checked against the catalogue before a book counts as downloaded (FR-002).
- **(b) foliate-js and `Range`:** from the source (`vendor/foliate-js/view.js` `fetchFile`), a URL is fetched whole and read as a Blob, so it never sends `Range`. A cached full 200 response is all it needs. The smoke test (T008) proves the offline open.
- **(c) `persist()` / `estimate()`, Chromium, fresh test origin:** `persist()` false (no interaction history, as MDN describes); quota about 10.7 GB here. The owner's phones (Android and iPhone) are read off the storage page during the preview check: it shows whether downloads are kept (T002 folded into T028).

## Spike log: spec 007 T001 (deployed lookups Worker, 2026-11-28)

- A second Worker with a cron, sharing the app's D1 and R2: works. It read 670 books, and wrote and deleted an R2 object.
- 40 paced Open Library requests in one run: 34 ms CPU, 44 s wall time, outcome `ok`.
  That's over the Free plan's 10 ms, and Cloudflare didn't stop it, but that isn't something to rely on.
- **Result:** 10 requests a run, cron every 5 minutes (DR-0014 update). The spike Worker was deleted.

## Spike log: spec 007 T002 (owner's library, read-only, 2026-11-28)

Run from the laptop with a throwaway script: Open Library search by ISBN, then one Wikidata query per
25 Open Library author IDs (P648). 544 requests in all. Counts only:

- 341 authors; 292 have at least one book with an ISBN (535 ISBNs).
- Open Library knew 367 of the 535 ISBNs; 365 of those have a first-published year.
- 188 authors paired by name with a work's author; no conflicts.
- 143 of them have one Wikidata item, 142 an English Wikipedia article; 79 of the 143 are living.
- **Authors with details: 142 of 341, 42%**, under SC-001's 60%. Taken to the owner.
- Where authors drop out: Open Library not knowing the ISBN, and 45 paired Open Library IDs
  with no P648 on Wikidata.
- **Fallback tried (owner's choice):** the Open Library author record's `remote_ids.wikidata`, for the
  58 Open Library IDs without P648. It recovered 6, so 147 of 341 authors, **43%**. 70 more requests.
  The bigger gap is the ISBNs Open Library doesn't know (168 of 535).
- **Title and author tried (owner's request):** when the ISBN misses, search Open Library by title (up to
  any `:`, `;` or `(`) and the first Calibre author, `limit=1`. 146 of the 168 misses found a work.
  Open Library hits 513 of 535; 245 authors paired by name; still no conflicts.
  **Authors with details: 187 of 341, 55%.** 267 requests with the ISBN answers cached.
  Not yet checked: whether `limit=1` picks the right work, which matters more for first-published years than
  for authors, since names must still agree. Sending titles and author names goes beyond FR-002 as written.

## Starting scope per spec

### Phase 1: mirror → spec 003 (does not depend on the spike)
- [x] Wrangler config, `pnpm run deploy` from the laptop (CI deferred, DR-0010; scaffold moved to spec 001)
- [x] D1 schema + migrations
- [x] Ingest API (`plan`, `books`, `commit`) with Zod contract
- [x] `longshelf library` (upload every format; KEPUB when present, per spec 003 FR-004)
- [x] Library UI: wire the spec 002 screens to real data (save a copy from Details)
- [x] PWA manifest + service worker (app shell, covers)
- [x] Cloudflare Access + service token
- [x] Upload the owner's real library and record the SC timings (spec 003 T039; phone check SC-003 by the owner)

### Phase 2: read → spec 004
- [x] foliate-js submodule + `Reader.svelte` (spec 002)
- [x] Offline downloads, storage settings page (in Cache Storage, not OPFS: DR-0013)
- [x] Web progress and outbox (in localStorage, not Dexie: DR-0013); the catalogue copy is in
      Cache Storage (spec 003)
- [x] Playwright smoke test: open app, go offline, open a book (`offline-reading.spec.ts`)
- [ ] Public showcase library (owner, 2026-11-24): a second, public deployment on its own
      subdomain that anyone can browse and read. It holds public-domain books the owner picks to
      represent them, and it grows out of the spec 003 test library. Needs:
      - a separate Worker, D1 and R2, so the private library's data and key never touch it;
      - a public, read-only mode: no Access, the fail-closed gate off for reading, ingest still
        locked to a service token;
      - AI off, or capped hard, because anyone can call it;
      - no personal reading progress shown;
      - a recorded cost check, because public traffic counts against the free allowances.
      - First collection: authors of African descent, under the US public-domain rule (DR-0011).
        Candidates are in `docs/showcase/african-descent.md`, built with the scripts in
        `docs/showcase/scripts/`.
      - Public domain only (owner, 2026-11-25). The showcase lists and hosts only
        public-domain books. Each 1 January, books entering the US public domain are added.
        (This replaces a same-day idea to also list in-copyright books with links to ebook stores.)

### Phase 3: device progress via Calibre columns → spec 005
- [ ] Store device location verbatim in `native_location`; merge status and position by separate timestamps
- [ ] Column config; `longshelf progress` (read columns, push; pull, `calibredb set_custom`)
- [ ] "Jump to Kobo position" prompt
- [ ] `longshelf install-timer` (systemd, launchd)

### Later, optional
- [ ] Layer 2 Kobo adapter: highlights, exact positions
- [ ] Reading stats
- [ ] OPDS catalogue and KOReader progress sync (parked spike above)
- [ ] Portable deployment (parked 2026-11-24): a Docker image others can install, beside the Cloudflare
      deploy. Sketch: `adapter-node`; `node:sqlite` for D1 (same SQL and migrations); a volume folder for
      R2; covers pre-sized by the CLI instead of the Images binding; AI off or any OpenAI-compatible
      endpoint; built-in single-owner login instead of Access. Case against: Calibre-Web, Kavita,
      Booklore and Komga already fill this space, and two hosts roughly double the test and support
      surface. Cost of waiting: spec 003 is building D1 and R2 access directly, so this would need
      storage interfaces retrofitted across the routes.
