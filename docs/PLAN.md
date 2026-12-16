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
| 007 | [Richer library data from Open Library](../specs/007-open-library/spec.md) | 003 | Locked 2026-11-27, amended 2026-11-28 (title and author fallback, SC-001 50%). DR-0014 accepted. Built 2026-11-29 on `006-open-library` (PR #4), 35 of 36 [tasks](../specs/007-open-library/tasks.md); renumbered from 006 after offline mode took that number. Deployed 2026-11-29; first fill done 2026-11-30: 54% of authors with details (JOURNAL). Left: the owner's hand check (SC-002) and SC-004 on the next new book (T036) |
| 008 | [Public showcase library](../specs/008-public-showcase/spec.md): `diaspora.longshelf.org` (DR-0011, DR-0015) | 003, 004 | Locked 2026-11-29 (first drafted as 007). First release chosen: 451 books (`docs/showcase/first-release.md`). [Planned](../specs/008-public-showcase/plan.md) 2026-11-29: same account with alerts (owner), fill in TypeScript. [Tasks](../specs/008-public-showcase/tasks.md): 22 of 40 built 2026-11-29 (public mode, gate, caching, targets, library check, fill; DocSouth filled into a scratch library). Merged to main 2026-11-30 unfinished; the private library gets only the library check and CLI targets. Resources made and mock approved 2026-11-30. Amendment 2 (public writer pages) locked 2026-11-30, planned and mostly built 2026-12-01 as Phase 8 (T041–T053 done): 37 of 56. Writer pages wait on the public library's first deploy (T029 upload, then T054–T056). Next: T001 free-plan checks, T013–T014. Amendment 5 (In its time, first years) locked, built and live on the public library 2026-12-08: 29 books with passages, 186 with first years. T078 finish review done 2026-12-08; T039, the finish review of the public pages, done 2026-12-13 (JOURNAL). Left: T079 site statement (owner), the resting page (T013), and the open tasks in the list |
| 009 | [Public OPDS catalogue](../specs/009-public-opds/spec.md), for any number of public libraries | 008 | Draft 2026-11-29. Locked 2026-12-09 (owner), with a footer link to the feed in place of an About block. [Planned](../specs/009-public-opds/plan.md) 2026-12-09 on `009-public-opds`: feed routes in the Worker, cached per catalogue; CPU measured first. [Tasks](../specs/009-public-opds/tasks.md): 26 of 27. Amendment 1 (owner, 2026-12-10): the footer link opens a page about the feed, `/opds-feed`. Live on diaspora.longshelf.org 2026-12-10, merged to main; left: the owner's hand check in KOReader (T027). The private feed is parked (OPDS spike below) |
| 010 | [Reader text settings](../specs/010-reader-settings/spec.md): phone bottom sheet, six fonts, More settings. Amends 002 FR-004 and FR-009 | 002, 004 | Locked 2026-12-01. Mock approved by the owner 2026-12-01 (`design-mocks/reader-settings.html`). [Planned](../specs/010-reader-settings/plan.md) 2026-12-01: fonts kept only once chosen (`fonts-v1`), two-glyph previews, no new dependency. Turn pages made the default the same day. [Tasks](../specs/010-reader-settings/tasks.md): 26, written 2026-12-10; MVP is the phone sheet (US1). Built, merged (PR #8) and deployed from main 2026-12-10 |
| 011 | [The Library is home](../specs/011-library-home/spec.md) (DR-0016) | 002, 006 | Approved in the live review 2026-12-05 (`design-mocks/library-home.html`). Built 2026-12-05 on `011-library-home`, 13 of 14 [tasks](../specs/011-library-home/tasks.md). Merged to main; public front page checked live 2026-12-09 (JOURNAL) |
| 012 | [Rich search autocomplete](../specs/012-search-autocomplete/spec.md) (DR-0008) | 002, 006, 008 | Mock approved (`design-mocks/search-autocomplete.html`) and spec locked 2026-12-09; built, merged and deployed 2026-12-10 |
| 013 | [Page-based reader progress](../specs/013-reader-progress/spec.md). Amends 002 FR-004 | 002, 004, 010 | Mock approved 2026-12-12 (`design-mocks/reader-progress.html`). Spec drafted the same day; print page numbers added after research and a council ([research](../specs/013-reader-progress/research.md)). Locked 2026-12-12 (owner), with Kindle's names: Page and Location. [Planned](../specs/013-reader-progress/plan.md) the same day: one counting module, no dependency. [Built](../specs/013-reader-progress/tasks.md) the same day on `013-reader-progress`; merged (#9), deployed and checked on a phone by the owner 2026-12-13 |
| 014 | [Drag the progress bar](../specs/014-reader-scrub/spec.md). Amends 013 FR-007 and FR-012 | 013 | Researched, with a council, 2026-12-12 ([research](../specs/014-reader-scrub/research.md)). Mock approved the same day (`design-mocks/reader-scrub.html`). Locked 2026-12-12 (owner). [Planned](../specs/014-reader-scrub/plan.md) the same day: one new component, no dependency. [Built](../specs/014-reader-scrub/tasks.md) and tested, in one PR with 013 (#9), merged and deployed 2026-12-13. Made easier to hit on a phone (#10), deployed and checked by the owner the same day |
| 015 | [Saved bookmarks](../specs/015-bookmarks/spec.md): web bookmarks and cross-reader sync path | 004, 013, 014 | Parked 2026-12-13 (owner). Researched across Calibre, Kobo, KOReader and other readers, with a council ([research](../specs/015-bookmarks/research.md)); draft spec saved and the non-functional Bookmark button hidden in the reader until picked up |
| 016 | [A library people can find](../specs/016-findable-library/spec.md): search engines and link previews for the public library. Replaces 008 R10 | 008, 009 | Council 2026-12-14 ([research R14](../specs/008-public-showcase/research.md)). Locked the same day (owner), with every book page listed. [Planned](../specs/016-findable-library/plan.md): page text added by the server, measured first; opening is the last, separate step. [Tasks](../specs/016-findable-library/tasks.md): deployed and open to search engines 2026-12-14, 26 of 29; left: previews in two chat apps, and checks after a week and eight weeks |
| 017 | [Public promo site at longshelf.org](../specs/017-promo-site/spec.md): project overview, live Diaspora case study, `calm`, and author links | 008, 016 | Council 2026-12-15. Mock approved 2026-12-16 (`design-mocks/promo-site.html`). Locked 2026-12-16 (owner). [Planned](../specs/017-promo-site/plan.md) 2026-12-16: standalone scriptless Workers Static Assets in `apps/site` ($0, shared tokens/fonts/favicons, `404.html`, `og-image.png`), followed by Diaspora footer link once live. [Tasks](../specs/017-promo-site/tasks.md): 22 of 23 done; live at `https://longshelf.org/` (PR #21, deployed 2026-12-16, version `09516cb7`, `test:previews` and `test:live` passing, `test:access` on `library.longshelf.app` passing) and Diaspora footer updated (`SiteFooter.svelte`). Left (`T021`): owner's test email to `takedown@longshelf.org`, chat-app preview check, and 10-second comprehension check |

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

## Spike: OPDS (public feed shipped in spec 009, 2026-12-10; the private feed stays parked)
Nothing below has been tested. Pick it up from the first unchecked item.

Owner, 2026-11-28: OPDS would be great for the public libraries (spec 008, the showcase). Consider it
again once spec 008 is done. A public feed needs no sign-in, so the Basic-auth problem below doesn't apply there.

Owner, 2026-11-29: OPDS gets its own spec, for both the public and the private library, with the right
sign-in for each. Later the same day: **public OPDS only, in spec 009**, built for any number of public
libraries. **The private feed is parked**; the research below is kept for when it's picked up.

### Research, 2026-11-29 (desk only; nothing tested)

**Clients.** OPDS 1.2 (Atom XML) is what every common reader speaks: KOReader (e-ink, Android, Linux),
Moon+ Reader and Librera (Android), Thorium (desktop), Yomu (iOS) ([awesome-opds][ao];
[getbookshelves guide][gb], a vendor source). No source confirms OPDS 2.0 (JSON) in KOReader; a Go
library lists KOReader under 1.2 only ([ophymx/opds][go]). So 1.2 first, 2.0 maybe later.

**Sign-in that readers support.**
- HTTP Basic is the one method readers share. KOReader has a Basic option, but not Digest (a
  [MobileRead post][mr], not from a KOReader developer). Standard Ebooks uses Basic for its member
  feed, with the email as the username and an empty password ([SE help][se]).
- [Authentication for OPDS 1.0][a4o] (draft) adds an authentication document that clients such as
  Thorium show as a login box; it lists Basic and two OAuth flows. OAuth support in readers is thin
  (FBReader lacks it, per [ebooks.com][eb]), so OAuth is not worth it.
- Tokens in the URL, as Kavita does (`/api/opds/<key>`, [Kavita wiki][kv]), work with readers that
  have no login fields, but the secret ends up in logs and history.
- Cloudflare Access service-token headers: readers can't send them (see above). mTLS: no reader support
  found.

**Getting past Cloudflare Access on the private library.** Two Access apps on one host, with a Bypass
on the feed's path, is the usual way. One user found that this stopped working after a month, since the
order of checks isn't guaranteed ([community thread][cfp]). A Bypass also turns off Access logging
([Access policies][cfa]). ASSUMPTION, to verify: a separate hostname with no Access app is more
predictable than a path Bypass.

**Existing servers, assessed (constitution V).** The Calibre content server has OPDS with Basic auth, but
runs only where Calibre runs. Calibre-Web serves OPDS behind Basic auth ([source][cw]), but would be a
second server to run. Kavita has per-user keys. None runs in the Worker. Building an Atom feed from the
catalogue already in D1 is small, so we'd build it, using these as references.

**Recommendation (for the spec, owner to decide):**
1. OPDS 1.2 Atom, with search (OpenSearch), feeds by author, genre and collection, newest, covers, and
   download links per format (EPUB, KEPUB). The same code serves both libraries.
2. Public (`diaspora.longshelf.org/opds`): no sign-in, cached hard so reading-app traffic stays in the
   free allowance (spec 008 cost check).
3. Private: its own hostname (for example `opds.longshelf.app`), outside Access, where the Worker checks
   HTTP Basic itself and fails closed. A password per device, generated long and random, named ("Kobo",
   "Phone"), stored hashed, revocable from settings. The feed's file links go through the same check.
   An authentication document on 401, so Thorium shows a login box.
4. Failed sign-ins are rate-limited; the feed is read-only; nothing is logged with a credential.
5. Not now: OPDS 2.0, OAuth, tokens in URLs, and KOReader progress sync (kosync, which belongs with
   spec 005).

[ao]: https://github.com/opds-community/awesome-opds
[gb]: https://github.com/getbookshelves/opds-catalog
[go]: https://pkg.go.dev/github.com/ophymx/opds
[mr]: https://www.mobileread.com/forums/showthread.php?p=3801329
[a4o]: https://drafts.opds.io/authentication-for-opds-1.0.html
[eb]: https://support.ebooks.com/hc/en-gb/articles/16431840147599
[kv]: https://wiki.kavitareader.com/guides/api/
[cfp]: https://community.cloudflare.com/t/cloudflare-access-exclude-path-from-authentication/204893
[cfa]: https://developers.cloudflare.com/cloudflare-one/access-controls/policies/index.md
[cw]: https://www.github.com/janeczku/calibre-web/blob/de1bc3f9af089d324037a6cfd47eaea2f3fab793/cps/opds.py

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

## Spike log: spec 016 T001 (deployed public Worker, 2026-12-14)

Measured on `diaspora.longshelf.org` (441 books, 122 writers) with `wrangler tail` CPU times, through a
throwaway route, since removed: the site went back to the version that was live (abe0f4af). Nothing was cached.

| Page | CPU per request, warm | Rows read |
|---|---|---|
| Longest book | 1-2 ms | 3 |
| Writer with the most books (161) | 1-3 ms | 726 |
| Booker T. Washington, the fifth-longest list | 1-4 ms | 876 |
| Largest shelf (118 books) | 1-3 ms | 890 |
| Home: every writer, genre and collection | 2-4 ms | 4,186 |
| Sitemap | 3-6 ms | 4,627 |
| Address update | 1-2 ms | 1,451 |

- The first request after the deploy took 23 ms, as in spec 009's spike. Cloudflare didn't stop it.
- The logs skipped some requests, so each line rests on 4 to 6 readings.
- One full crawl reads about 200,000 rows uncached, of 5 million a day. This is an estimate: 441 books, 122
  writers, 33 shelves (each also looks up its name), home and the sitemap.
- Not measured: escaping a full page with its head tags, and crawlers that run the app.
- **The plan holds.** Every page is under 10 ms warm and a crawl is under 500,000 rows.

## Spike log: spec 009 T001 (deployed public Worker, 2026-12-10)

Measured on `diaspora.longshelf.org` (441 books) with `wrangler tail` CPU times, through a throwaway
route, since removed (deployed without it as efcd2932).

| Work | CPU per request |
|---|---|
| A 25-book page from D1 rows, rendered as XML | 1–5 ms warm; 22 ms on the first request after a deploy |
| Authors list over every book (`json_each` in D1), 25 a page | 0–1 ms |
| Search: slim D1 query, index built, one search | 14–32 ms |
| Search reusing the index this isolate built | 2–5 ms |
| Search loading a serialized index (stands in for one the CLI uploads) | 7–20 ms |

- Pages and lists: the plan holds (research R1), no pre-rendering needed.
- Search: building the index costs 14–32 ms once per isolate; afterwards 2–5 ms. A prebuilt
  index isn't much cheaper to load, so research R3's rung 2 is dropped. Owner ruling needed: keep the
  site's search in the Worker (the first search in a new isolate goes over 10 ms; Cloudflare didn't
  stop any of these, as in spec 003's spike, but that isn't guaranteed) or use a plain D1 search
  without typo tolerance (breaks FR-006).
- **Owner ruling (2026-12-10):** keep the site's search in the Worker, the index kept per isolate,
  answers cached; an occasional first search over 10 ms is accepted.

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

## Spike log: spec 008, DocSouth to EPUB (2026-11-29, throwaway)

Can DocSouth's texts, which have no EPUBs, make good showcase ebooks? Tried on four: Henry Box Brown's
*Narrative* (prose), Horton's *The Hope of Liberty* (poetry), Du Bois's *Morals and Manners* (tables),
Chesnutt's *Frederick Douglass*. Path: TEI/XML from the DocSouth Data ZIPs → XHTML (a small stdlib
Python converter) → Calibre's `ebook-convert` → EPUB 3. No new dependency.

- **Text:** good. Of the 34 first-release books, 17 were double-keyed and 17 OCR'd then spell-checked and
  verified against the print (TEI `editorialDecl`). A scan for typical OCR errors found almost none.
- **`<sic corr="…">`** marks the printer's errors; use the correction in a reading edition.
- **Structure:** chapters become the contents list (20–34 entries); poems keep stanzas and line breaks;
  tables render as tables (on a narrow page the right edge clips: set table width and a smaller size).
- **Illustrations:** referenced by entity name, not in the ZIPs. The Wayback Machine serves them
  (`web.archive.org/web/2026id_/https://docsouth.unc.edu/<coll>/<slug>/<entity>.jpg`, checked on
  `brownfp` and `browncv`). The `cv` image is a photo of the original cover: use it as the EPUB cover.
- **To fix in the real script:** the UNC credit goes at the back as a colophon, not the front; keep the
  title page together; drop empty placeholders; set title, author and date from the TEI source header.
- **Author-only:** both Du Bois Atlanta reports are edited (`<editor>`), so they were dropped.
- **Licence:** the data readme (2014) gives CC BY 4.0; each file keeps a 2004 "personal use" notice. The
  newer readme is followed; recorded in `docs/showcase/first-release.md`.
- Not done: a side-by-side with Gutenberg's Chesnutt (#10986), because Gutenberg was down for maintenance.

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

## Spike log: spec 008 amendment 2, Wikidata coverage (2026-12-01, throwaway)

Run from the laptop with a throwaway script: a Wikidata name search for each author in
`docs/showcase/first-release.csv`, taking the first human born by 1935, then their claims and sitelinks.
Matches were read by Claude against the item descriptions, not by the owner. First-release authors only:

- 123 writers. Name search alone found the right person for 105.
- 10 came back as the wrong person, for example William Still as a Royal Navy officer and Walter White
  as a soldier. 8 found no human at all, including Dumas, the two Grimkés and the Crafts (a joint entry).
- Of the 105: 101 have an English Wikipedia article, 1 more (John Jea) has one in another language,
  and 88 have a portrait. **104 of 123, 85%, would show a bio or portrait.**
- Nearly all of the other 18 have Wikidata items and Wikipedia articles that a person can find.
  With the reviewed list, coverage should land above 90%.
- **Result:** FR-026's reviewed list is needed; matching by name alone gives about 1 wrong person in 12.
  SC-008 raised from 70% to 90% (owner, 2026-12-01).
- **Correction (2026-12-01, building the list):** 4 of the 105 were also the wrong person (David Walker,
  John Jea, Louis Hughes, Peter Randolph), so name search alone was right for 101 and wrong for 14,
  about 1 in 9. The John Jea "other-language article" above was the wrong man's. The reviewed list
  (`docs/showcase/writers.csv`) has 121 of 123 matched: Claude approved 113 from Wikidata's description
  and dates against the books, and the owner approved the other 8. Charles Thompson and John Thompson
  have no Wikidata item.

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
