# Implementation Plan: Public OPDS catalogue

**Branch**: `009-public-opds` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/009-public-opds/spec.md` (locked 2026-12-09)

## Summary

Each public library serves an OPDS 1.2 feed at `/opds`, with no sign-in, so reading apps such as
KOReader can browse, search and download its books. The feed is a set of SvelteKit server routes in
the existing Worker. Each page reads only the D1 rows it needs, renders Atom XML with template
strings, and is cached per catalogue version, so it stays inside the free plan's CPU and request
limits (research R1, R5). Search runs the site's own MiniSearch rules in the Worker so the results
match (R3). Book files and covers use the existing `/api/files` and `/api/covers` routes. The private
library answers 404 on every feed path, behind its unchanged sign-in (R4). Visitors find the feed
through an "OPDS feed" link in the public footer (R7).

## Technical Context

**Language/Version**: TypeScript; SvelteKit 3 and Svelte 5 on Cloudflare Workers.

**Primary Dependencies**: existing stack; MiniSearch (already used, DR-0008). `@xmldom/xmldom`
(already in the workspace) added to `apps/web` as a dev dependency for the feed tests only (R6);
approved by the owner 2026-12-09. `jing` for the on-demand schema check (research R6, revised), not
installed by the project.

**Storage**: D1 `book`, `book_file` and `catalog`, read only; the Workers Cache API for answers. No
migration.

**Testing**: Vitest (feed rendering and rules, search parity, gate), Playwright (public build: browse
and download; private build: 404), the access probe, an on-demand schema check.

**Target Platform**: Cloudflare Workers Free plan; reading apps KOReader, Moon+ Reader, Librera,
Thorium.

**Project Type**: web app (`apps/web`) with shared types (`packages/shared`).

**Performance Goals**: each feed page under 10 ms of Worker CPU (R1, measured first); under 3 seconds
to open on an e-reader over home wifi (SC-004).

**Constraints**: £0 a month (SC-007); read-only; no cookies; nothing on the private library changes
except the 404s.

**Scale/Scope**: 441 books and 122 writers on the public library today; any number of public
libraries by settings.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Calm & low-load | Pass | No sign-in, no tracking; short pages; one plain footer link. |
| II. Outcomes over ceremony | Pass | Gates are a real download through the feed and the hand check in KOReader. |
| III. Dual interface | Pass | Reader: the feed in their app. Operator: nothing to run; settings name the feed; the probe and cost check. |
| IV. What, not how | Pass | The spec is tool-free; choices are here and in research.md. |
| V. Adopt before building | Pass | Calibre's content server, Calibre-Web and Kavita assessed (spec Assumptions; `docs/PLAN.md`); none runs in the Worker. Reuses the site's search, shelves, file and cover routes. |
| VI. Decisions recorded | Pass | No new recurring cost and no new service, so no new DR; research.md records each decision with alternatives. |
| VII. Challenger before locking | Pass | Challengers on R1 (hand-built XML) and R3 (search CPU) in research.md, with rulings and a fallback ladder. |
| VIII. Cite or mark assumption | Pass | Sources cited; four assumptions marked, each with a checking task. |
| IX. Economy | Pass with a watched risk | £0; CPU per page is the risk, measured in the first task, with a fallback (R1, R3). |
| X. Solo-operable | Pass | Ships with the normal deploy; nothing new to run. |
| XI. Honest by construction | Pass | Every entry names its source and licence; no tracking, no cookies. |

Longshelf principles: few moving parts (no new service or table); Calibre stays the source of truth
(read-only); device-agnostic (any OPDS app); one dev-only dependency, approved by the owner 2026-12-09; TypeScript and plain SQL.

Re-check after Phase 1: no violations. Risks to watch:
- **CPU per page** (R1, R3): measured on the deployed public library before the rest is built. If
  over, pages move to pre-rendering in the CLI and search to a prebuilt index.
- **Search parity** (R3): if only the `LIKE` fallback fits, FR-006 can't hold; the owner rules.

## Project Structure

### Documentation (this feature)

```text
specs/009-public-opds/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/opds.md
└── tasks.md             # /speckit-tasks, next
```

### Source Code

```text
apps/web/src/
├── lib/server/opds/
│   ├── xml.ts           # escape, feed and entry builders (template strings)
│   ├── queries.ts       # the D1 reads: pages of books, authors, genres, collections, files
│   ├── feed.ts          # page → Response: headers, ETag, Cache API
│   └── search.ts        # the site's search rules over a slim index (R3)
├── routes/opds/
│   ├── +server.ts                     # navigation start
│   ├── new/+server.ts
│   ├── authors/+server.ts, authors/[id]/+server.ts
│   ├── genres/+server.ts, genres/[slug]/+server.ts
│   ├── collections/+server.ts, collections/[slug]/+server.ts
│   ├── search/+server.ts
│   └── opensearch.xml/+server.ts
├── lib/server/mirror/gate.ts          # '/opds' added to the public reads
├── lib/components/SiteFooter.svelte   # "OPDS feed" link, public only
└── app.html or +layout.svelte         # the autodiscovery link, public only
apps/web/scripts/test-access.ts        # probe gains /opds
apps/web/tests/unit/opds-*.test.ts
apps/web/tests/e2e/opds.spec.ts
docs/DEPLOY.md                         # cost check gains feed traffic
```

**Structure Decision**: the feed lives in the existing web app and Worker, beside the routes it
links to. Shared helpers it reuses stay where they are: `shelfSlug` and `sourceInfo` in
`packages/shared`, the search module in `apps/web/src/lib/search`.

## Complexity Tracking

No violations to justify.
