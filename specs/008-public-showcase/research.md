# Research: Public showcase library (spec 008)

Phase 0 of the plan. Each item: decision, why, what else was weighed. Items marked **Owner** wait on
the owner's ruling. Sources at the end; anything unsourced is marked ASSUMPTION.

## R1. Isolating the public library's free allowances (**Owner**)

**Finding.** On the Workers Free plan, the daily limit is 100,000 requests per account, reset at
00:00 UTC. Past it, a fail-closed route shows Cloudflare's own Error 1027 page ([limits][wl]). R2's
free tier (10 GB-month, 1M Class A, 10M Class B a month) and D1's (5M rows read and 100k written a
day, 5 GB storage) are per account too ([R2][r2], [D1][d1]). So a public library in the same account
as the private one shares every allowance with it. A busy day for `diaspora.longshelf.org` could
take `library.longshelf.app` down until midnight UTC, and the visitor would see Cloudflare's error
page, not the calm resting message FR-017 asks for.

**Options.**

| Option | What it means | Weighed |
|---|---|---|
| **A. Second Cloudflare account** (recommended) | The public library lives in its own free account, with its own allowances. `longshelf.org` moves to it; the private library stays on `longshelf.app` in today's account | Full isolation at £0. One-time setup: a second login, its own deploy token. A subdomain can't sit in a different account from its zone on the Free plan (ASSUMPTION, to verify), so the zone moves, which is fine since `longshelf.org` isn't used yet |
| B. Same account, a ceiling in the public Worker | The rate-limiting binding (open beta, 10 or 60 second windows, counted per Cloudflare location) caps public requests | Approximate by design: per-location counts mean the real total can pass the ceiling ([rate limit][rl]). Shares R2 and D1 anyway |
| C. Same account, caching only | Lean on caches and low traffic | No guarantee for the private library |

**Recommendation.** A, plus caching (R5). Every allowance is then the public library's own, and
the hard stops of the Free plan become its spending cap.

## R2. What visitors see at the limit (FR-017)

**Decision.** The app shell (HTML, JS, CSS) is served from the deployment's static assets. When an
API call fails with the daily-limit error, the app shows the calm resting page itself.

**Why.** Cloudflare's 1027 page can't be restyled on the Free plan (ASSUMPTION). ASSUMPTION, to
check in the first task: requests for static assets are not counted as Worker requests, so the
shell still loads at the limit. If they are counted, the resting message can't be ours at the limit,
and the cost check records that.

## R3. Spending can't run away (FR-017, SC-003)

**Decision.** Book files and covers are served through the Worker, never from a public R2 address.

**Why.** R2 has no hard cap: past its free tier it bills. Going through the Worker means R2 reads
can never exceed the Worker's daily request limit (100k a day is about 3M a month, under R2's 10M
free Class B reads). D1 and Images stop at their limits rather than bill ([Images][im]: past 5,000
transformations, cached ones are still served, new ones aren't).

**Alternatives.** A public R2 domain behind the CDN would save Worker requests, but nothing would
stop it billing under a scraper.

## R4. Public reading in the gate (FR-004, FR-005)

**Decision.** A third rule in `lib/server/mirror/gate.ts`: when the deployment's `PUBLIC_READING`
setting is exactly `"1"`, reads are open to anyone; `/api/ingest/*` still needs the CLI service
token, checked as today. Writes are a short, explicit list (ingest, progress, AI, details-enabled),
and any write path not on the open list is refused.

**Why.** It keeps today's fail-closed behaviour: a missing or misspelt setting means the private
rules, so nothing opens by accident. The private deployment's config never sets it, and a test
checks that.

**Alternatives.** A separate app: more code to keep in step, against FR-002 (same code, settings
only).

## R5. Mode and caching

**Decision.** A third build mode, `LONGSHELF_LIBRARY=public`, beside `sample` and `mirror`. It reads
the mirror catalogue but turns off place sync, AI, author-detail Settings and anything showing the
owner's own reading (FR-008, FR-009). Catalogue, covers and files carry long cache lifetimes, since
they're keyed by SHA-256 and never change.

**Why.** The mode is already a build-time switch (`vite.config.ts`, `lib/library/index.ts`), and the
client needs to know at build time which parts to leave out.

## R6. The showcase deployment

**Decision.** Its own wrangler config, `apps/web/wrangler.showcase.jsonc`: route
`diaspora.longshelf.org`, its own D1 and R2, no AI binding, no lookups Worker, `PUBLIC_READING=1`.
A `deploy:showcase` script beside `deploy`. If R1 goes with option A, it deploys with the second
account's token.

## R7. Upload targets and the library ID (FR-003, FR-003a)

**Decision.**
- The CLI config gains named targets: `{ "targets": { "private": {url, clientId, clientSecret,
  library}, "showcase": {…} } }`. `longshelf library --target showcase`. Today's flat config is read
  as the `private` target, so nothing breaks. A target without a `library` is refused; there's no
  fallback to Calibre's last-opened library.
- The CLI sends the Calibre `library_id` (the one-row table in `metadata.db`) with the plan request.
  A new D1 table `mirror_identity` stores the first one seen. Later plans with a different ID are
  refused with a plain message naming both.

**Why.** Two independent guards: the target names the library, and the mirror itself refuses a
stranger even if the config is wrong.

## R8. Fill command language (**Owner**)

**Finding.** The DocSouth conversion parses TEI/XML. Python's standard library does this (the spike
used it); Node has no built-in XML parser. Principle 4 says ask before adding a dependency;
principle 5 says TypeScript everywhere.

| Option | Weighed |
|---|---|
| **A. Python, standard library only** (recommended) | Lives with the showcase research scripts in `docs/showcase/scripts/`, which are Python already. An operator tool run once a year, not product code. No new dependency. Breaks "TypeScript everywhere" for this tool only |
| B. TypeScript in the CLI with an XML parser | Keeps one language; adds a dependency (for example `fast-xml-parser`) for one source |
| C. TypeScript, Calibre does the XML | Calibre can't read TEI, so no |

Either way, writes to Calibre go through `calibredb` and `ebook-convert` (principle 2).

## R9. Downloading from the sources (FR-021, FR-022)

- **Gutenberg:** the main site is for people; automated access can get an IP blocked. Bulk copies
  come from mirrors, and Gutenberg recommends rsync ([robot policy][pgr], [mirroring][pgm]). For 355
  books, the fill fetches each EPUB from a listed mirror over HTTP, one at a time with a delay, which
  the robot policy allows for its harvest interface. ASSUMPTION: a mirror serves the generated EPUBs
  at the `cache/epub/<id>/` paths; checked on the first run.
- **Standard Ebooks:** bulk zips are a Patrons Circle benefit ([bulk downloads][seb]). No published
  rate rule was found. 62 books, one at a time with a pause, from each book's own download link, is
  modest. Joining the Patrons Circle is the courteous alternative (a small donation, **Owner** may
  choose).
- **DocSouth:** texts from the ZIPs already saved; illustrations and covers from the Wayback Machine,
  one at a time (spike, `docs/PLAN.md`).

## R10. Search engines

**Decision.** Keep `noindex` for the first release; the owner decides later.

**Why.** The spec doesn't ask for indexing, and the app renders in the browser, so indexing would be
weak anyway. Changing it later is one header.

## Challenger

**Strongest case against R1-A:** a second account is a second thing to look after, and moving the
zone means the open-source site (`longshelf.org`) lives with the public library forever.
**Answer:** the owner already runs Cloudflare; a second free account is a login, not a server. The
private library's safety is worth it. If the owner rejects it, B is the fallback, with the
risk recorded in the cost check.

## Sources

[wl]: https://developers.cloudflare.com/workers/platform/limits
[rl]: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
[r2]: https://developers.cloudflare.com/r2/pricing
[d1]: https://developers.cloudflare.com/d1/platform/limits
[im]: https://developers.cloudflare.com/images/pricing
[pgr]: https://gutenberg.org/policy/robot_access.html
[pgm]: https://gutenberg.org/help/mirroring.html
[seb]: https://standardebooks.org/bulk-downloads

- Cloudflare, [Workers limits][wl] and [rate limiting binding][rl].
- Cloudflare, [R2 pricing][r2], [D1 limits][d1], [Images pricing][im].
- Project Gutenberg, [robot access][pgr] and [mirroring][pgm].
- Standard Ebooks, [bulk downloads][seb].
