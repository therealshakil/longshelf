# Research: Public showcase library (spec 008)

Phase 0 of the plan. Each item: decision, why, what else was weighed. Items marked **Owner** wait on
the owner's ruling. Sources at the end; anything unsourced is marked ASSUMPTION.

## R1. Isolating the public library's free allowances

**Owner ruling (2026-11-29): same account, caching only, with alerts on in case of need.** The
second-account and rate-limiter options below were declined. Caching (R5) carries the load; alerts
(R11) warn the owner before the shared daily limit is reached.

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

**Recommendation at the time.** A, plus caching (R5). Not taken; the risk to the private library is
accepted and watched by alerts (R11), and recorded in the cost check.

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
A `deploy:showcase` script beside `deploy`, in the same Cloudflare account (R1).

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

## R8. Fill command language

**Owner ruling (2026-11-29): TypeScript, with an XML dependency.** "Much better a TypeScript dep than
a whole different language." The fill is a `longshelf fill` command in `packages/sync-cli`.

**Dependency:** `@xmldom/xmldom` 0.9.12 (MIT, no dependencies of its own, maintained, last release
2026-08). It gives a DOM, which handles TEI's text mixed with markup the way the spike's
ElementTree did. `fast-xml-parser` 5.12.1 was weighed: also maintained, but six dependencies of its
own and an object model that needs `preserveOrder` for mixed text. Installed with an exact version.

The options weighed before the ruling:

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

**Decision.** Keep `noindex` for the first release; the owner decides later. *Replaced by [spec 016](../016-findable-library/spec.md), 2026-12-14.*

**Why.** The spec doesn't ask for indexing, and the app renders in the browser, so indexing would be
weak anyway. Changing it later is one header.

## R11. Alerts before the shared limit (owner ruling, R1)

**Finding.** No documented alert warns a Free-plan account as it nears 100,000 requests a day. A
2021 post said Workers usage notifications were on by default for new free plans
([usage notifications][wun]); it may be out of date. Cloudflare's current alerts are spend-based,
for paid accounts ([budget alerts][ba]).

**Decision.**
1. First task: the owner checks the dashboard's Notifications page for a Workers usage notification
   and turns it on if offered.
2. If there is none: a small scheduled Worker (`wrangler.usage-watch.jsonc`) runs hourly, reads the
   account's Workers requests for the day from Cloudflare's GraphQL Analytics API with a read-only
   token, and emails the owner once a day when the total passes 60,000, and again past 85,000. Email
   goes through Cloudflare Email Routing's send binding to the owner's verified address. ASSUMPTION:
   the Analytics API and Email Routing's send binding are available on the Free plan; checked in
   that task. The hourly run costs 24 requests a day.

**Why.** It keeps the owner's ruling (one account) while giving warning before the private library
is affected.

**Checked 2026-12-04 (T001a, owner in the dashboard).** The Notifications page is now
Settings → Alerts. Its "product usage alert" offers only R2 Storage and R2 Class A and B
operations; there is no Workers usage alert on the Free plan. The account already has a default
budget alert and two Access service-token alerts.

**Then (same day): a Monitor replaces decision 2.** Observability → Monitors (beta) is on the Free
plan. The owner set a threshold monitor: dataset HTTP Requests (account-wide, no filter, so it
over-counts rather than under-counts), Count rows, ≥ 42 a minute averaged over 1 hour (60,000 a
day spread evenly), run every 15 minutes, repeat at most every 24 hours, email to the owner. It
warns on pace, not on the day's running total. The usage-watch Worker is not built; T001 (c) and
(d) are no longer needed for alerts. Workers Logs was not used: none of the Workers has logs on,
and turning them on would store visitors' requests.

## R12. Where writer pages link out (amendment 4, calm council 2026-12-03)

**Question.** The owner asked about Goodreads, or better and more open platforms, for Read more
(reviews and readers, plus scholarship and archives). They also asked for a link to each work
not in the library instead of "Free in the US by". Five advisors on four models checked the
sources, then cross-reviewed each other anonymously.

**Findings.**
- **Goodreads:** has had no public API since December 2020 ([Infodocket][gr]). Wikidata holds
  author ids (P2963) and work ids (P8383). One logged-out author page showed no buy buttons, only an
  "An Amazon Company" footer. It is the only place with many reader reviews for these writers. That
  was unverified, because fetches returned the wrong pages.
- **Open Library work pages:** these show Borrow, plus Amazon (`tag=internetarchi-20`) and
  Bookshop.org buy links under an affiliate notice ([example][olw]). Reviews ask for a login. The
  works not here are the in-copyright ones, so linking there gets round FR-010 by one step. The
  writer's author page was not checked.
- **Wikipedia:** no store, ads or login prompt. A work's English article comes from the work's
  Wikidata sitelink, in the query the lookups already run ([P648 for Open Library][p648]).
- **StoryGraph and BookWyrm:** no Wikidata property found. **LibraryThing:** P7400, unchecked.
- **Scholarship:** Library of Congress (P244) and SNAC (P3430) are already stored. VIAF is P214.

**Decision (owner).** Works link to their Wikipedia article, and to nothing when there is none
(FR-042). Read more holds Wikipedia, Project Gutenberg, Open Library (the author page), Library of
Congress, SNAC and VIAF (FR-043). Goodreads is not linked. Gutenberg was left off the council's list
by oversight; a side agent caught it, and the owner put it back.

**Blind spot, named by the chair.** No open, store-free place has real reader reviews for these
writers yet. Open Library's author page comes closest.

## R13. Takedown page and footer (calm council 2026-12-14; mock approved by the owner the same day)

Mock: `design-mocks/takedown.html`.

**What others do**

- [Tufts](https://tarc.tufts.edu/research/policies-fees/takedown-protocol-for-sensitive-information-in-tufts-archival-research-center) takes material down temporarily while it looks into a rights issue.
- The [National Library of Australia](https://www.library.gov.au/services/contact-us/takedown-requests) removes only in extraordinary circumstances, weighs the requester's connection to the material, and may reinstate.
- The [Digital Library Federation guide](https://reuse.diglib.org/?p=3122) says to name which concerns qualify, community and cultural ones included.
- [17 USC 512(c)](https://www.law.cornell.edu/uscode/text/17/512) covers storage "at the direction of a user" and needs a registered agent. The owner picks the books here, so it probably doesn't apply (inference, not legal advice).
- [Project Gutenberg's German case](https://cand.pglaf.org/germany) shows that a book free in the US can still bring a claim elsewhere.
- [NN/g on footers](https://www.nngroup.com/articles/footers/): people look there for contact and privacy, or as a last resort.

**Council**

Seats: Contrarian (Gemini 4 Neon xhigh) and Executor (Gemini 4 Neon medium) through agy; First principles (Claude Opus), Subtractor and ND/User (Claude Sonnet) native.

- Agreed: a visible email address, no form, no oath or DMCA wording, no deadline, and plain words on what removal can't reach.
- Rights claims: take down first, then check (four of five after round 2; the Subtractor would read first). Everything else is read first.
- Name: "Takedown" for the link (four of five; ND/User prefers "Report a problem"). The page heading is in plain verbs.
- Book pages: no link (three of five).
- Footer rights line: four of five would restore it. Left out, because the owner removed it on 2026-12-09 and About says it.
- Source code link: the chair's call, not the council's. The credit sentence already links there, and five links fit one row at 360px.

**Shorter version (owner, 2026-12-14: simpler, shorter, address inline, no copy box)**

Three seats, one round: Subtractor and ND/User (Claude Sonnet), Contrarian (Gemini 4 Neon medium, after xhigh timed out). All three wrote one heading and a few short paragraphs, with no sections. The country question moved into the prefilled email (the Contrarian wanted it on the page). The line about mistakes went (two of three).

**Still open:** how replies are sent. Email Routing only receives, so a reply shows the owner's own address unless sending is set up.

## R14. Opening the library to search engines (calm council 2026-12-14, a suggestion; the owner decides)

Replaces R10 if accepted. Nothing is built.

**Today.** `robots.txt` disallows everything and every Worker response says `noindex, nofollow`. Pages are built in the browser, so a crawler gets the same empty shell everywhere. An unknown address answers 200. There's no sitemap.

**Evidence**

- Google runs JavaScript, but from a queue, and says server-side or pre-rendering "is still a great idea" because not all bots can. A page blocked in `robots.txt` can't have its `noindex` read ([JavaScript basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)).
- Vercel's December 2024 study found the large AI crawlers didn't run JavaScript ([Vercel](https://vercel.com/blog/the-rise-of-the-ai-crawler)).
- Cached pages still count towards the Worker limit; only static files are free ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)). A full crawl is about 600 of 100,000 daily requests.
- Standard Ebooks is open, has a sitemap, and asks some bots to stay off downloads and full text ([robots.txt](https://standardebooks.org/robots.txt)).

**Council.** Contrarian (Gemini 4 Neon xhigh) and Executor (Gemini 4 Neon medium) through agy; First principles (Claude Opus), Subtractor and ND/User (Claude Sonnet) native. Two rounds.

- **Page content:** the Worker adds each page's real text, title, links and preview tags from small D1 queries, as the OPDS feed does (four of five). The Contrarian holds out for static pages, because Worker pages share the daily limit.
- **Writer addresses:** change to names before anything is indexed, with redirects (four of five). The Subtractor would wait and keep writers out of the sitemap.
- **Books with little to say:** 191 of 441 have a description or a period passage. Index those; the other 250 open and preview normally but say `noindex` (four of five). The Executor would index all.
- **Order:** real text first, blocks off last (all five, after round 2).
- **Closed:** reader, book files, feed, search and API. The private library stays closed by default.
- **AI bots:** ask for search yes, training no (four of five). The Contrarian would block them. It's a request either way.
- **Left out:** structured data, generated descriptions, bot-only pages.

**Owner, 2026-12-14:** accepted, with one change: all 441 books are listed, not 191. Spec 016 is locked on that.

**To check first:** CPU per page on the free plan (limit 10 ms), as spec 009 T001 did for the feed.

## Challenger

**Strongest case against the ruling (one account):** one viral link to a book could exhaust the
shared 100,000 requests and lock the owner out of their own library until midnight UTC.
**Ruling (owner):** accepted, with alerts (R11) and heavy caching (R5). The cost check records the
risk and how to move the public library to its own account if it ever happens.

## Sources

[wl]: https://developers.cloudflare.com/workers/platform/limits
[rl]: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
[r2]: https://developers.cloudflare.com/r2/pricing
[d1]: https://developers.cloudflare.com/d1/platform/limits
[im]: https://developers.cloudflare.com/images/pricing
[pgr]: https://gutenberg.org/policy/robot_access.html
[pgm]: https://gutenberg.org/help/mirroring.html
[seb]: https://standardebooks.org/bulk-downloads
[wun]: https://blog.cloudflare.com/introducing-workers-usage-notifications/
[ba]: https://developers.cloudflare.com/billing/manage/budget-alerts/
[gr]: https://www.infodocket.com/2020/12/13/report-goodreads-plans-to-retire-api-access-disables-existing-api-keys/
[olw]: https://openlibrary.org/works/OL45804W
[p648]: https://www.wikidata.org/wiki/Property:P648

- Cloudflare, [Workers limits][wl] and [rate limiting binding][rl].
- Cloudflare, [R2 pricing][r2], [D1 limits][d1], [Images pricing][im].
- Project Gutenberg, [robot access][pgr] and [mirroring][pgm].
- Standard Ebooks, [bulk downloads][seb].
- Cloudflare, [Workers usage notifications][wun] (2021) and [budget alerts][ba].
