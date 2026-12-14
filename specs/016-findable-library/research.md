# Research: A library people can find

Spec 016, locked 2026-12-14. The council and the outside evidence are in
[spec 008 research, R14](../008-public-showcase/research.md). This file holds the decisions the plan
rests on. ASSUMPTION marks what a task still has to check.

## R1. How the text gets into the page

**Decision.** The app keeps rendering in the browser. On a public library the server hook adds two pieces
to the HTML shell: head tags, and a plain block with the page's text and links. A one-line script in the
head marks the page as running scripts, and CSS hides the block then. The app removes it once it's up.

**Why.** Without scripts, the block is the page. With scripts, a visitor sees what they see today, with no
flash (US1 scenario 3). The hook already writes into the shell this way (`hooks.server.ts`,
`transformPageChunk`). Everyone gets the same HTML (FR-006).

**Alternatives**

- **Render the real pages on the server.** No second version of the text, which is its strength. But every
  page and its data loading would have to run on the server, where today they read the whole catalogue
  (8 ms warm, 19 ms cold, `docs/PLAN.md` spec 003 T003), and the home page draws 441 covers. Rejected.
- **Static files made at deploy.** Stale after an upload (FR-015).
- **`<noscript>`.** Simpler, but a crawler that runs scripts may ignore it. ASSUMPTION, not researched.

**Challenger.** "Hidden text that can drift from the app looks like a trick." Ruling: accepted as a risk.
The block is built from the same stored fields, the app shows the same facts, and a test compares the
heading, dates, biography and book titles in the block with the rendered page.

## R2. Reading the data

**Decision.** Small D1 queries, as the feed does (spec 009 R1), kept in the Workers cache. The key holds the
catalogue's SHA, the details' SHA, the build version and the library's settings.

**Writer details come from the published copy.** `author_detail.details` holds what the lookups found. The
owner's corrections (hidden places, relations and works) are applied only when the details document is
built (`lookups/publish.ts`, `showcaseEntry`). Reading the raw rows would show what was hidden. Parsing the
whole document (286 KB) for one page is wasteful, so publishing also saves each writer's corrected entry in
a new column, and the page reads that.

**Limits.** 10 ms of CPU a request; a 25-book feed page takes 1 to 5 ms warm and 22 ms on the first request
after a deploy (`docs/PLAN.md`, spec 009 T001). D1 allows 5 million rows read a day
([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)), and a query for one writer scans every
book. ASSUMPTION, checked first: each page type stays under 10 ms warm, and one full crawl reads under
500,000 rows.

## R3. Writer addresses

**Decision.** `/library/authors/<name>`, made with the function that already names shelves (`shelfSlug`). A small
table remembers every address a writer has had.

- All 122 names today give different addresses.
- The table notes which catalogue it matches. The first page built after an upload brings it up to date.
- Same number, new name: a rename. The new address is current and the old one leads to it.
- Same name, new number, and the old number gone: the same writer re-added. The address stays.
- Two writers with one name at once: the later one gets `-2`, and keeps it.
- Today's numbers are saved once as old addresses and never updated, because Calibre may reuse a number.
- A writer whose number and name change in the same upload can't be followed. The old address is not found.

The app makes the same address from the name. The few exceptions (`-2`) travel in the library's meta tag,
which is empty today. The private library keeps its numbers and doesn't change (decided while building: nothing
there needs names).

**Alternative.** Work it out from the name alone, with no table. It loses renames and old numbers (FR-002).

## R4. Not found

**Decision.** The hook looks up the book, writer or shelf first. If it isn't there, the answer is the same app
shell with status 404 and `noindex`, so the visitor still sees the app's own page.

## R5. What crawlers are told

**Decision.** Every answer says `noindex` unless the page is on the allowed list and the library is open.

- **The setting** is `LISTED_AT`, holding the address the library is open at: `diaspora.longshelf.org`. Empty or
  missing means closed. It counts only on a public build, and only when the request is for that address, so a
  preview, a local run or the private library stays closed even with it set (FR-018). It also gives the one
  address each page calls its own (FR-004).
- **`robots.txt` becomes a route**, because a static file is the same in both builds. The private library keeps
  today's answer, `Disallow: /`.
- **The public library allows crawling, open or closed.** This differs from today's file. A crawler that's
  blocked in `robots.txt` never sees `noindex`
  ([Google](https://developers.google.com/search/docs/crawling-indexing/block-indexing)), so closing the library
  with a block would leave pages listed. It also lets link previews work before the library opens. Every page
  still says `noindex, nofollow` while closed, so FR-017 holds.
- **The catalogue and details stay readable** with `noindex`. Google runs the app, and without them it would see
  an error page.
- **AI training:** a `Content-Signal` line asks for search yes, AI answers yes, training no
  ([Cloudflare](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt)). Crawlers
  that exist only for training are also named. Checked 2026-12-14 on each company's own
  page: [GPTBot](https://developers.openai.com/api/docs/bots),
  [ClaudeBot](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler),
  [Google-Extended](https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers),
  [Applebot-Extended](https://support.apple.com/en-us/119829), [CCBot](https://commoncrawl.org/ccbot) and
  [meta-externalagent](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers). Meta's also
  collects for its products, so some Meta AI answers may leave the library out.

## R6. The list of pages

**Decision.** `/sitemap.xml` is a route, built from the ids in D1 and cached like the pages. It answers 404 while
the library is closed. Books carry the date their record changed. Other pages carry none, because we don't
hold a true one.

## R7. Link previews

**Decision.** Open Graph tags: title, summary, address, and the cover or portrait when there is one, with
`twitter:card` set to `summary`. A cover is the stored JPEG, not the small WebP the pages show, since some previews
may not read WebP. After moving to another page in the app, the first page's tags are removed: phones share the
address they name.

## R8. Summaries

**Decision.** Made from fields, never generated. A book: its description's first sentences if it has one, else
"*Title* by Writer, first published in 1901. Free to read online or download." A writer: their dates line and
how many books are here. Cut at a word near 160 characters.

With every book listed (FR-012), the 250 without a description differ only by their facts. Search engines may
skip some of them. The sitemap offers them and nothing depends on it.
