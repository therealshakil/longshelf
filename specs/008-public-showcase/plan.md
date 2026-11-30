# Implementation Plan: Public showcase library

**Branch**: `008-public-showcase` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-public-showcase/spec.md` (locked 2026-11-29)

Resuming note: run Spec Kit commands from this worktree (`/home/shakil/Projects/ribbon-008`). The
`setup-plan.sh` script uses the current folder, so from the main checkout it picks the wrong feature.

## Summary

The same Longshelf code, deployed a second time at `diaspora.longshelf.org` with its own D1 and R2
in the same Cloudflare account (owner ruling, research R1). A new build mode, `public`, and a gate
rule switched on by `PUBLIC_READING="1"` open reading to anyone while uploads still need the service
token, failing closed (R4, R5). Place sync, AI and author details are off there. Book files and covers
are served through the Worker with long cache lifetimes, so R2 can't bill past the Worker's daily
limit (R3), and the app shows its own resting page if the limit is reached (R2). Alerts warn the owner
before the shared daily limit (R11).

The showcase gets its own Calibre library, built by a new `longshelf fill` command in TypeScript
(owner ruling, R8) from `docs/showcase/first-release.csv`: Standard Ebooks and Gutenberg EPUBs are
downloaded gently, DocSouth texts are converted from TEI with `@xmldom/xmldom` and Calibre's
`ebook-convert`. Each book carries its source as a Calibre identifier, which the book page and About
page turn into credit (data-model). The CLI gains named targets, and every mirror remembers the
Calibre library it was first filled from and refuses any other (FR-003, FR-003a, R7).

## Technical Context

**Language/Version**: TypeScript (Node 24 for the CLI; SvelteKit 3 and Svelte 5 for the app)

**Primary Dependencies**: existing stack; one new: `@xmldom/xmldom` 0.9.12 in `packages/sync-cli`
(owner ruling R8). Calibre's `calibredb` and `ebook-convert` at run time (already required).

**Storage**: D1 `longshelf-diaspora` and R2 `longshelf-diaspora` (new, same account); one new
migration, `0007_mirror_identity.sql`, applied to both mirrors.

**Testing**: Vitest (gate, ingest identity, targets, TEI conversion, fill planning), Playwright (a
public-reading spec on a `public` build; mirror e2e for the identity refusal), the access probe in a
public variant.

**Target Platform**: Cloudflare Workers Free plan; the CLI on Linux and macOS.

**Project Type**: web app (`apps/web`) and CLI (`packages/sync-cli`), with shared types
(`packages/shared`).

**Performance Goals**: book pages and the reader as fast as on the private mirror (SC-001); a full
fill of 451 books unattended (SC-004a), about 20 minutes with the pauses (ASSUMPTION).

**Constraints**: £0 a month; fail closed; no visitor tracking; nothing on the private library's
behaviour changes except the identity check on upload.

**Scale/Scope**: 451 books, about 1 GB (ASSUMPTION); one public library now, more possible.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1.*

| Principle | Status | How |
|---|---|---|
| I. Calm & low-load | Pass | No sign-up, no banners, no tracking; a calm resting page at the limit; the fill resumes where it stopped. |
| II. Outcomes over ceremony | Pass | Gates are the public e2e, the access probe and the owner's phone read. |
| III. Dual interface | Pass | Visitor: the public library. Operator: `longshelf fill`, targets, the identity refusal, the alerts. |
| IV. What, not how | Pass | The spec is tool-free; choices are here and in research.md. |
| V. Adopt before building | Pass | Reuses the mirror wholesale; Calibre's converter; an existing XML library rather than a parser of our own. |
| VI. Decisions recorded | Pass | DR-0011 (copyright), DR-0015 (name); research.md records the owner's rulings on R1 and R8. No new recurring cost, so no new DR. |
| VII. Challenger before locking | Pass | Challenger in research.md (one account); the owner ruled. |
| VIII. Cite or mark assumption | Pass | Sources cited; assumptions marked, each with a checking task. |
| IX. Economy | Pass with a watched risk | £0; the shared daily limit is the risk, accepted by the owner with alerts and caching (R1, R11). |
| X. Solo-operable | Pass | One fill, one upload, one deploy script; alerts come by email. |
| XI. Honest by construction | Pass | Every book names its source and licence; no money, no tracking. |

Longshelf principles: Calibre stays the source of truth (fill writes through `calibredb`);
TypeScript everywhere (R8); one new dependency, asked and approved.

Re-check after Phase 1: no violations. Risks to watch:
- **Shared daily limit** (R1): a busy public day could stop the private library until midnight UTC.
  Watched by alerts; the cost check records how to move the public library to its own account.
- **Static assets at the limit** (R2): if they count as Worker requests, the resting page can't be
  ours at the limit. Checked in the first task.

## Project Structure

### Documentation (this feature)

```text
specs/008-public-showcase/
├── spec.md
├── plan.md                  # this file
├── research.md              # R1–R11, owner rulings, challenger
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── gate-and-ingest.md
│   └── cli.md
├── checklists/requirements.md
└── tasks.md                 # next: /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── wrangler.showcase.jsonc          # new: diaspora.longshelf.org, own D1/R2, PUBLIC_READING
├── wrangler.usage-watch.jsonc       # new, only if no dashboard alert exists (R11)
├── usage-watch.ts                   # new, same condition
├── migrations/0007_mirror_identity.sql
├── src/hooks.server.ts              # public rule wired in
├── src/lib/server/mirror/gate.ts    # the open list, fail closed (R4)
├── src/lib/server/mirror/ingest.ts  # identity check in plan() (R7)
├── src/lib/server/mirror/serve.ts   # public cache headers (contract)
├── src/lib/library/index.ts         # 'public' mode: no place sync, AI or details
├── src/routes/about/+page.svelte    # new: collection, rule, sources, takedown (FR-013)
├── src/routes/book/[id]/+page.svelte# source and licence line (FR-012)
├── src/lib/components/Resting.svelte# new: the resting page (FR-017)
├── scripts/test-access.ts           # --public variant
└── tests/e2e/public-reading.spec.ts # new

packages/shared/src/
├── library/types.ts                 # Book.source
└── library/sources.ts               # new: kind → name, link, licence

packages/sync-cli/src/
├── config.ts                        # targets, legacy flat config as "private"
├── main.ts                          # --target, `targets`, `fill`
├── calibre.ts                       # library_id; source identifiers
├── upload.ts                        # sends the library identity
└── fill/                            # new: list.ts, sources.ts, docsouth.ts (TEI → XHTML), calibre-write.ts

design-mocks/showcase.html           # new: About, resting, source credit, public shell (FR-018)
docs/DEPLOY.md                       # showcase section, cost check, alerts, identity reset
```

**Structure Decision**: no new app or package. The public library is a build mode and a second
wrangler config of `apps/web`; the fill lives in the existing CLI under `fill/`. The design catalogue
gains pages for the new components (the catalogue rule).

## Complexity Tracking

No violations to justify. The one accepted risk (shared daily limit) is the owner's ruling, recorded
in research R1.
