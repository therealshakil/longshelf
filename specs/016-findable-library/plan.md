# Implementation Plan: A library people can find

**Branch**: `016-crawlable` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/016-findable-library/spec.md` (locked 2026-12-14)

## Summary

The public library's server adds each page's real title, text and links to the HTML it already sends. Writers
get addresses made from their names, remembered in a small table. Missing pages answer as missing. A
sitemap and a new `robots.txt` follow, and one setting opens the library once the live site passes its checks.

## Technical Context

**Language/Version**: TypeScript, SvelteKit 3, Svelte 5

**Primary Dependencies**: existing stack only

**Storage**: D1, one additive migration: a table for writer addresses and a column for published writer details

**Testing**: Vitest with a local D1; Playwright with axe, scripts on and off; a live probe

**Target Platform**: the public library on Cloudflare's free plan

**Project Type**: web app (`apps/web`)

**Performance Goals**: under 10 ms of CPU a page when warm; no slower for visitors

**Constraints**: no new dependency, no change to the design, private library stays closed, offline still works

**Scale/Scope**: 441 books, 122 writers, 33 shelves, 4 other pages: about 600 addresses

## Order of work

1. **Measure.** A throwaway route on the live public site builds one page of each kind. Record CPU and rows read.
   If a page goes over, stop and bring the numbers to the owner.
2. **Addresses.** The table, named links, redirects, real not-found answers (US3).
3. **Text and previews.** The page text, head tags and published writer details (US1, US2).
4. **Crawlers.** `robots.txt`, the sitemap, the setting, left off (US4).
5. **Check it live, closed.** Merge, deploy from main, run the probe, try two chat apps.
6. **Open it.** Its own small change, after the owner says yes.

## Decisions

- **D1. Text beside the app, not server rendering** ([R1](research.md)). Hidden when scripts run, so nothing flashes.
- **D2. Corrected details only** ([R2](research.md)). The page never reads raw lookups, which hold what the owner hid.
- **D3. Addresses are remembered** ([R3](research.md)), so renames and old numbers keep working.
- **D4. The setting is the address itself** ([R5](research.md)), so it can't open a preview or the private library.
- **D5. Crawling is allowed while closed** ([R5](research.md)), because a blocked crawler can't read "don't list this".
  Pages still say it, so nothing is listed early.
- **D6. Closed by default, page by page.** A new page is unlisted until someone adds it to the list.

## Constitution Check

| Principle | How this plan meets it |
|---|---|
| I. Calm and low-load | Visitors see no change. Nothing to watch, and one setting undoes it. |
| II. Outcomes over ceremony | The first step can stop the work cheaply. |
| III. Dual interface | People and crawlers get the same page. The owner's view is one probe command. |
| IV. What, not how | Choices are here, not in the spec. |
| V. Adopt before building | Sitemap, Open Graph and robots standards; the feed's queries and cache; the shelf naming function. |
| VI. Decisions recorded | Spec 016 replaces 008 R10, with pointers both ways. No DR: no technology changes. |
| VII. Challenger before locking | Council with a Contrarian; the owner decided, and overruled it on thin books. |
| VIII. Cite or mark assumption | Sources and assumptions in research. |
| IX. Economy | No dependency, £0 a month. |
| X. Solo-operable | No step after an upload. |
| XI. Honest by construction | Nothing generated, credits kept, the owner's corrections respected. |

**Gate: pass**, before and after design.

## Project Structure

```text
apps/web/
├── migrations/0008_findable.sql
├── src/app.html                          # places for head tags and text
├── src/hooks.server.ts                   # adds them; status, redirect and robots header
├── src/lib/server/pages/                 # new: page text, addresses, listing rules, sitemap (+ tests)
├── src/lib/server/lookups/publish.ts     # saves each writer's corrected entry
├── src/lib/server/mirror/ingest.ts       # updates addresses after an upload
├── src/lib/library/writer-address.ts     # new: the address, shared by server and app
├── src/routes/robots.txt/, sitemap.xml/  # new; static/robots.txt goes
├── src/routes/+layout.svelte             # removes the block once the app is up
├── 8 files that link to writers          # use the name
├── scripts/test-findable.ts              # new: the live probe
└── wrangler.showcase.jsonc               # LISTED_AT, empty
```

## Risks

- **Two versions of the text can drift.** A test compares them.
- **A crawler that runs the app also downloads the catalogue (780 KB with details).** Step 1 doesn't show this;
  the week after opening does. The daily limit is shared with the private library.
- **Books abroad.** 35 books may be protected in other countries (FR-014, DR-0011). The takedown page is live.
