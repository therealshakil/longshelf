# Implementation Plan: Public showcase library (in progress)

**Branch**: `008-public-showcase` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Status**: Phase 0 started, paused at the usage limit. Resume with `/speckit-plan` in
`/home/shakil/Projects/ribbon-008`. Don't run `setup-plan.sh` from the main checkout: it picks the wrong
feature. This worktree's `.specify/feature.json` already points here.

## Found so far (codebase read, 2026-11-29)

- **Gate:** `apps/web/src/hooks.server.ts` and `lib/server/mirror/gate.ts` refuse everything without
  a valid Access token; `/api/ingest/*` needs the CLI service token. Public reading needs a third
  rule: reads open, ingest still CLI-only, fail-closed if the public setting is missing.
- **Mode:** build-time `LONGSHELF_LIBRARY` gives `sample` or `mirror` (`vite.config.ts`,
  `lib/library/index.ts`; `SYNCS_PLACES`). A `public` mode, or a flag beside `mirror`, turns off
  place sync, AI and Settings blocks.
- **Deploy:** `wrangler.jsonc` has one route (`library.longshelf.app`), D1 `longshelf` and R2
  `longshelf`, plus `wrangler.lookups.jsonc`. The showcase needs its own config (route
  `diaspora.longshelf.org`, D1 and R2 of its own, no AI binding) and a deploy script.
- **Library ID:** Calibre's `metadata.db` has a one-row `library_id` table. The check (FR-003a)
  fits in `ingest.ts` `plan()`, with a new migration storing the first library's ID.
- **CLI targets:** `packages/sync-cli/src/config.ts` holds one url, key and library. FR-003 needs
  named targets with no fallback to Calibre's last-opened library.

## Open questions for research (the web search hit the usage limit)

- **Free allowances are per account**, so public traffic shares the private library's daily Worker
  requests. Can a public spike take the private library down? Options: a self-imposed ceiling in
  the public Worker (rate-limiting binding?), a separate Cloudflare account, or caching. Verify the
  current Workers Free limits, whether static assets are free and uncounted, and what visitors see
  at the limit (error 1027?), so the "resting" message (FR-017) can be shown by the app itself.
- **R2 has no hard cap**: serving files through the Worker bounds R2 reads by the Worker's limit;
  a public R2 domain would not. Verify the R2, D1 and Images free tiers.
- **Fill command language:** the DocSouth TEI conversion needs an XML parser. Python's standard
  library has one (used in the spike); TypeScript would need a new dependency (principle 4: ask), and
  principle 5 says TypeScript everywhere. Decision for the owner.
- **Download rules:** Gutenberg's robot policy (mirrors for bulk), Standard Ebooks' download links
  and any rate guidance.
- **Indexing:** the mirror sends `noindex`. Should a public library be indexed by search engines?
  The spec doesn't say; keep `noindex` until the owner decides.

## Still to do

research.md (the above, with sources), data-model.md, contracts (gate, ingest library ID, CLI
targets, fill command), quickstart.md, the Constitution Check, then `/speckit-tasks`.
