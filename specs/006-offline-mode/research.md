# Research: Offline mode (spec 006)

Design research (web.dev offline UX guidelines, Kindle, Apple Music, Spotify) was done in the mock round and is recorded in `docs/JOURNAL.md`, 2026-11-28. This file settles how to build it.

## R1. One "offline" signal for every view

**Decision**: a small shared store, `lib/offline/connection.svelte.ts`, holding `offline: boolean`. The root layout already derives the header's state from `navigator.onLine` and the catalogue's source; it writes that result into the store. Tiles, search rows and the Download control read it.

**Rationale**: FR-012 counts a weak signal as offline. Only the layout knows that the catalogue came from the saved copy (the `x-longshelf-source` header, spec 003). One store keeps the header, shelves and search in agreement, and updates without a reload (FR-016).

**Alternatives**: each component reads `navigator.onLine` (misses the weak-signal case, and disagrees with the header); pass a prop down every page (touches every route).

## R2. The Downloaded tab's data

**Decision**: the tab reads `downloads.list()` (spec 004) in the browser, joins each entry to the catalogue by `bookId`, and sorts by the latest `readAt` among the book's positions; never-read downloads follow, newest `savedAt` first. It listens to the `downloads` change event. A download whose book left the catalogue is listed from the entry's own title (spec 004 FR-007 behaviour).

**Rationale**: downloads are per device, so the list can only come from this device. Everything needed is already stored; no new storage.

**Alternatives**: load it in `+page.ts` (runs on the server in sample mode, where Cache Storage doesn't exist).

## R3. The Download control

**Decision**: rewrite `DownloadButton.svelte` as a 44px round icon button with the states in the mock, keeping its storage logic and its `preview` prop for the design catalogue. The progress ring is an SVG circle whose `stroke-dashoffset` follows download progress, with no CSS transition (DESIGN.md: no decorative motion). The tick opens a small menu built like the book page's existing More menu (a disclosure list), closing on Escape and on a click outside. The More menu loses "Remove download" and "Downloads on this device", since the tick's menu now holds them. The size moves to the Details list in the book page.

**Rationale**: matches the approved mock and the music-app pattern; reuses spec 004's tested `download`, `update`, `remove` and `status`.

**Alternatives**: a Bits UI dropdown (heavier for three items, and the page's other menu is a disclosure list, so two patterns would sit side by side).

## R4. The cover stand-in

**Decision**: one `Cover.svelte` used by every place that draws a cover (BookTile, SearchResults, CurrentBook, LedgerRow, PeriodicalRow, CollectionStack, BookHeader, the storage page). It renders the image when there is one, and switches to the binding when there is none or the image fails to load (`onerror`). The box keeps its 2:3 ratio in both cases, so nothing shifts (FR-020). Small sizes show the first letter through a CSS container query on a wrapper, so one component serves every size. The letter is worked out in TypeScript (skip a leading "The", "A" or "An").

**Rationale**: offline, a cover that was never seen fails to load through the service worker, so `onerror` covers both FR-018 cases with one path. Container queries are Baseline across current browsers ([MDN, read 2026-11-28](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_size_and_style_queries)).

**Alternatives**: a stand-in per component (seven copies); checking the covers cache before rendering (a read per tile, and races the image).

**Finding from the mock**: container units used on the element that is itself the container refer to an outer container, not itself. Padding is in percent; only the children use `cqi`.

## R5. Keep a downloaded book's cover (FR-021)

**Decision**: after a successful download, the page also stores the book's cover URL in the service worker's `covers-v1` cache (`cache.add`). Failure to store the cover never fails the download.

**Rationale**: covers are content-addressed and cache-first already (spec 003), so one extra request is enough. Removing a download leaves its cover: it is small, and the cache is shared with covers the owner has simply seen.

**Alternatives**: store covers inside `books-v1` (a second place for covers, and the service worker would need to look in both).

## R6. The Downloaded tab in the tab row

**Decision**: `LibraryTabs.svelte` gains a last tab, `downloaded`, whose content is the download icon with `aria-label="Downloaded"` and a `title`. CSS sets it apart (`margin-left: auto`, a hairline before it) and keeps it in view on phones (`position: sticky; right: 0` inside the scrolling row, on the page background). The arrow-key and Home/End handling already loops over `TABS`, so it includes the new tab. `?tab=downloaded` keeps it in the address, like the others.

**Rationale**: the Same Place Rule (DESIGN.md) is met: one fixed position on every visit and device.

## R7. Offline marking in tiles and rows

**Decision**: `BookTile`, `SearchResults`, `LedgerRow` and `CurrentBook` compute `away = connection.offline && !onDevice().has(book.id)`. When `away`, the cover gets `opacity` and `grayscale(1)`, the title takes the muted text colour (which still meets 4.5:1 on the page in every theme, checked in the mock), and a "Needs a connection" line with the cloud-off icon is added. The words are part of the link's text, so screen readers hear them. Search rows also show "On this device" offline for downloaded books.

**Rationale**: FR-012 to FR-015. Fading only the cover keeps text contrast (FR-014).

**ASSUMPTION**: the muted text token meets 4.5:1 on the page background in Night as it does in light and dark. Checked by the a11y matrix (T-a11y in tasks).

## Challenger (Principle VII)

**Strongest counter-case**: "Hide what can't open offline; fading 700 books is noise." Answer: the owner chose fade-and-label in the mock round over hiding, after the web.dev guidance that hiding makes content seem to vanish. The Downloaded tab is the focused view for anyone who wants only what opens.

**Second counter-case**: "Saving covers on download (FR-021) grows storage silently." Answer: a cover is tens of KB against a book's MB, and the owner accepted FR-021 when locking the spec.
