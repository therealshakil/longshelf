# Tasks: Public promo site at longshelf.org

**Input**: Design documents from `/specs/017-promo-site/` (`spec.md` locked 2026-12-16, `plan.md`, `research.md`, `contracts/pages.md`, `quickstart.md`) and approved mock `design-mocks/promo-site.html`.

**Tests**: Included where the spec's success criteria require them (SC-002 accessibility & responsive, SC-003 link/placeholder checks, SC-004 link previews, SC-005 `404` status, SC-006 isolation).

**Organization**: Tasks are grouped by user story (`US1`–`US4`) in priority order so each increment is independently testable. Notice **T012** (Stage 2 Diaspora footer update, FR-013) explicitly waits until **T020** confirms `https://longshelf.org/` is live.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Maps user-story tasks to `US1`, `US2`, `US3`, or `US4` from `spec.md`
- Paths are relative to the repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the standalone `apps/site` workspace package with zero new dependencies

- [X] T001 Create `apps/site/` directory structure (`src/`, `scripts/`, `tests/`) and `apps/site/package.json` (`build`, `preview`, `test`, `test:e2e`, `deploy`, `lint`, `typecheck` scripts referencing existing workspace `@longshelf/shared`, `wrangler`, `vitest`, `@playwright/test`, `@axe-core/playwright`), and add `"deploy:site": "pnpm --filter site run deploy"` to root `package.json`
- [X] T002 [P] Create scriptless Cloudflare Workers Static Assets configuration in `apps/site/wrangler.jsonc` (`name: "longshelf-site"`, `compatibility_date`, `assets: { directory: "./dist", not_found_handling: "404-page" }`, `routes: [{ pattern: "longshelf.org", custom_domain: true }]`, `workers_dev: false`, no `main`, no D1/R2/Access bindings)
- [X] T003 [P] Add `apps/site/tsconfig.json`, `apps/site/.gitignore` (ignoring `dist/`), and Playwright config in `apps/site/playwright.config.ts` wired to serve `apps/site/dist/` via `wrangler dev` on a free port

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared Bedside Page token export, static build assembly, and edge headers that every story relies on

- [X] T004 Add plain-CSS token output (`tokensToPlainCss` or `{ tailwind?: boolean }` option omitting Tailwind's `@theme inline` block) in `packages/shared/src/tokens/to-css.ts`, export it from `packages/shared/src/tokens/index.ts`, and add unit tests in `packages/shared/src/tokens/to-css.test.ts` verifying light, dark, and `[data-theme]` custom properties match `tokensToCss` without `@theme inline`
- [X] T005 Implement Node 24 build script in `apps/site/scripts/build.ts` that rebuilds `apps/site/dist/`, generates `apps/site/dist/tokens.css` from `packages/shared/src/tokens/index.ts`, copies self-hosted fonts (`Literata-var.woff2`, `Literata-Italic-var.woff2`, `AtkinsonHyperlegibleNext-var.woff2`) from `apps/web/static/fonts/`, copies shared favicons (`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`) from `apps/web/static/`, copies the five verified covers from `design-mocks/promo-covers/` into `apps/site/dist/covers/`, and copies all static files from `apps/site/src/` into `apps/site/dist/`
- [X] T006 [P] Create `apps/site/src/_headers` setting `Cache-Control: public, max-age=0, must-revalidate` plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY` on `/*`, and `Cache-Control: public, max-age=604800, stale-while-revalidate=86400` on `/fonts/*`, `/covers/*`, `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`, and `/og-image.png` per `specs/017-promo-site/contracts/pages.md`

**Checkpoint**: Foundation ready — `pnpm --filter site build` assembles `dist/tokens.css`, shared fonts, favicons, covers, and `_headers` cleanly.

---

## Phase 3: User Story 1 - Hiring lead or engineer evaluates Longshelf and its author (Priority: P1) 🎯 MVP

**Goal**: Deliver the complete Bedside Page single-page promo site at `/` introducing Longshelf, its three-part system architecture, `How it's built` ledger, `Built on calm`, and `Built by Shakil` with zero placeholders and full accessibility.

**Independent Test**: Run `pnpm --filter site build && pnpm --filter site test && pnpm --filter site test:e2e`; open `/` in desktop (`1440x900`) and phone (`390x844`) viewports in light and dark modes with scripts on and off — zero axe violations, zero horizontal overflow, accurate architecture claims, favicons loaded, and GitHub / Longshelf / `calm` links working.

- [X] T007 [P] [US1] Create `apps/site/src/styles.css` ported from approved `design-mocks/promo-site.html` consuming `/tokens.css` variables and self-hosted `/fonts/*.woff2` (`@font-face`), keeping `--r-control` sheet rules, `--r-accent` primary links, `2.75rem` controls, zero cards/kickers/decorative motion, dark theme parity, and responsive layout down to 320 px and 200% zoom
- [X] T008 [US1] Create semantic single-page markup in `apps/site/src/index.html` ported from approved `design-mocks/promo-site.html` (Bookend header, opening thesis and CTAs, three-part pipeline, `How it's built` two-Worker ledger and deliberate boundaries, `Built on calm`, `Built by Shakil` with GitHub/Longshelf/`calm` links only and no availability line or placeholders, footer with progressive-enhancement theme toggle) and wire `<link rel="icon">` (`favicon.ico`, `favicon.svg`), `apple-touch-icon.png`, `theme-color` light/dark, and `text-scale` per `specs/017-promo-site/contracts/pages.md`
- [X] T009 [P] [US1] Write Vitest output tests in `apps/site/scripts/build.test.ts` validating `apps/site/dist/` file inventory (HTML, CSS, 3 fonts, 3 favicons, 5 covers), `tokens.css` parity with `packages/shared/src/tokens`, zero placeholder words, zero frozen catalogue count strings, and required author/project URLs
- [X] T010 [US1] Write Playwright + axe E2E tests in `apps/site/tests/promo-site.spec.ts` verifying `/` returns `200`, zero axe WCAG 2.2 AA violations in light and dark modes at `1440x900` and `390x844`, zero horizontal overflow at `390px` and `200%` text zoom, full content readability with scripts disabled, manual theme toggle with scripts enabled, and `/favicon.ico`, `/favicon.svg`, and `/apple-touch-icon.png` returning `200`

**Checkpoint**: User Story 1 MVP is complete, built, and passing unit and Playwright/axe checks locally.

---

## Phase 4: User Story 2 - Reader or Calibre user explores Longshelf and opens Diaspora (Priority: P1)

**Goal**: Frame Longshelf Diaspora cleanly as a live public case study with real verified covers, attribution, and self-hosting guide links, and connect `diaspora.longshelf.org`'s footer back to `https://longshelf.org/` once live.

**Independent Test**: Verify the case-study section in `apps/site/src/index.html` loads all five real Standard Ebooks covers without overflow, links cleanly to `diaspora.longshelf.org`, `/about`, and `docs/DEPLOY.md`, and (in Stage 2 after live launch) confirm `diaspora.longshelf.org`'s footer links "Longshelf" to `https://longshelf.org/` while keeping "Source code" linked to GitHub.

- [X] T011 [US2] Verify and lock the `Live case study: Longshelf Diaspora` section in `apps/site/src/index.html` (five `/covers/cover-*.png` public-domain Standard Ebooks covers, attribution naming Standard Ebooks, Project Gutenberg, and Documenting the American South, links to `https://diaspora.longshelf.org/`, `https://diaspora.longshelf.org/about`, and `docs/DEPLOY.md`, zero frozen counts) and add Playwright assertions in `apps/site/tests/promo-site.spec.ts` verifying all five cover `<img>` elements render with `naturalWidth > 0`, unclipped `2:3` aspect ratio, and contained horizontal scrolling on `390px`
- [ ] T012 [US2] **Stage 2 (blocked until T020 confirms `https://longshelf.org/` is live):** Update `apps/web/src/lib/components/SiteFooter.svelte` public branch (`{#if info}`) so "Longshelf" links to `https://longshelf.org/` and `<nav aria-label="Footer">` includes `Source code` (`https://github.com/therealshakil/longshelf`), leaving the private branch unchanged; verify 390 px mobile wrapping and existing `apps/web` tests, merge via PR to `main`, and run `pnpm run deploy:showcase`

**Checkpoint**: Both P1 reader and hiring-lead journeys work end to end; Stage 2 Diaspora footer update is clearly gated behind live launch.

---

## Phase 5: User Story 3 - Sharing or finding longshelf.org in chat or search (Priority: P2)

**Goal**: Make `https://longshelf.org/` cleanly indexable with crisp WhatsApp/Open Graph link previews (`1200x630` `og-image.png`), valid `robots.txt` and `sitemap.xml`, and real HTTP `404` responses for missing paths.

**Independent Test**: Request `/` and `/nonexistent` from local `wrangler dev` with scripts disabled, confirm `og:title`, `og:description`, `og:url`, `og:image`, and `404` status, and pass `pnpm --filter web test:previews` against the preview and live URLs.

- [X] T013 [P] [US3] Create calm Bedside Page not-found page in `apps/site/src/404.html` sharing `/tokens.css`, `/styles.css`, all three favicons, `theme-color`, `text-scale`, `<meta name="robots" content="noindex">`, plain "Page not found" copy, and a primary link back to `https://longshelf.org/`
- [X] T014 [P] [US3] Create `apps/site/src/robots.txt` (allow crawling, sitemap `https://longshelf.org/sitemap.xml`, Spec 016 search-yes/training-no signal) and `apps/site/src/sitemap.xml` (listing `https://longshelf.org/` only) per `specs/017-promo-site/contracts/pages.md`
- [X] T015 [P] [US3] Write deterministic Playwright preview-card generator in `apps/site/scripts/gen-og-image.ts` and generate `apps/site/src/og-image.png` (`1200x630` PNG under 150 KB in Longshelf's Bedside Page style: Bookend mark, `Longshelf`, thesis headline, `longshelf.org`), embedding provenance with `impeccable embed-prompt`
- [X] T016 [US3] Add canonical URL, `og:type`, `og:site_name`, `og:url`, `og:title`, `og:description`, `og:image`, `og:image:width`, `og:image:height`, `og:image:alt`, and `twitter:card` tags (each opening with `property=` or `name=`) to `apps/site/src/index.html` per `specs/017-promo-site/contracts/pages.md`, and extend `apps/site/scripts/build.test.ts` and `apps/site/tests/promo-site.spec.ts` to assert head tags, `og-image.png` dimensions (`1200x630`) and size (`< 600 KB`), `robots.txt`, `sitemap.xml`, and HTTP `404` on `/nonexistent`
- [X] T017 [US3] Run `pnpm --filter web test:previews` against a local `wrangler dev -c apps/site/wrangler.jsonc` preview server (using `--only /` or local sitemap check) and confirm zero Meta/WhatsApp preview findings

**Checkpoint**: Search metadata, `404` handling, `og-image.png`, and link previews pass every rule locally.

---

## Phase 6: User Story 4 - Owner updates and deploys longshelf.org solo (Priority: P2)

**Goal**: Provide a single documented solo-operator preview, probe, and deploy workflow from `main`, verify live links and isolation, and confirm Email Routing and both libraries remain untouched.

**Independent Test**: Follow `specs/017-promo-site/quickstart.md` end to end: build, test, deploy from `main` via `pnpm run deploy:site`, pass `test-live.ts` and `test:previews`, and confirm `diaspora.longshelf.org`, `library.longshelf.app`, and `takedown@longshelf.org` are unaffected.

- [X] T018 [P] [US4] Document `longshelf.org` local preview, checks, DNS verification, and `pnpm run deploy:site` in `docs/DEPLOY.md` and add `deploy:site` to `AGENTS.md`
- [X] T019 [P] [US4] Implement live verification script in `apps/site/scripts/test-live.ts` checking `/` (`200`), `/nonexistent` (`404` with link back to `/`), `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`, `/og-image.png`, `/robots.txt`, `/sitemap.xml` (`200`), and every outbound `https://` link on `/` returning `2xx`/`3xx` (including public reachability of `https://github.com/therealshakil/longshelf`)
- [ ] T020 [US4] Branch cleanly onto `017-promo-site` (off `main` once `calm-link` lands), open and merge PR #1 to `main`, confirm `https://github.com/therealshakil/longshelf` is public and `longshelf.org` apex DNS has no conflicting `A`/`AAAA`/`CNAME` record beside Email Routing MX/TXT, run `pnpm run deploy:site`, and verify live with `pnpm --filter web test:previews https://longshelf.org` and `node apps/site/scripts/test-live.ts https://longshelf.org`
- [ ] T021 [US4] Run post-cutover isolation and human verification (SC-001, SC-006): confirm `https://diaspora.longshelf.org/` loads cleanly, run `pnpm --filter web test:access https://library.longshelf.app`, send a test email to `takedown@longshelf.org`, inspect a live chat-app preview of `https://longshelf.org/`, and run the 10-second comprehension check (then unblock Stage 2 **T012**)

**Checkpoint**: `https://longshelf.org/` is live, isolated, verified, and unblocks Stage 2 (`T012`).

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Full workspace verification and roadmap record keeping

- [X] T022 [P] Run full workspace checks (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm --filter site test:e2e`) and confirm zero regressions across `packages/shared`, `apps/site`, and `apps/web`
- [ ] T023 Update `docs/PLAN.md` row `017` (and `design-mocks/README.md` with approved `promo-site.html` record) with deploy status, task completion count, and Stage 2 (`T012`) outcome

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 (`T001`–`T003`) — blocks all user stories.
- **Phase 3 (US1, P1)**, **Phase 4 (US2 — T011)**, **Phase 5 (US3, P2)**, and **Phase 6 (US4 — T018, T019)**: All depend on Phase 2; once Phase 2 is done, `US1`, `US2` (`T011`), `US3`, and `US4` local tasks can proceed in parallel or sequentially by priority.
- **Live Cutover Gate (`T020` -> `T021` -> `T012`)**:
  - `T020` (deploy `longshelf.org` from `main`) waits on all local build/test tasks (`T001`–`T011`, `T013`–`T019`, `T022`).
  - `T021` (live isolation & email check) runs right after `T020`.
  - `T012` (Stage 2 Diaspora footer update in `SiteFooter.svelte`) MUST wait until `T020` confirms `https://longshelf.org/` is live (FR-013).
- **Phase 7 (Polish)**: `T022` runs before PR merge (`T020`) and again after `T012`; `T023` closes the spec record.

### Parallel Opportunities

- **Phase 1:** `T002` (`wrangler.jsonc`) and `T003` (`tsconfig.json`, `.gitignore`, `playwright.config.ts`) run in parallel after `T001`.
- **Phase 2:** `T006` (`_headers`) runs in parallel with `T004` (`to-css.ts`) and `T005` (`build.ts`).
- **Phase 3 (US1):** `T007` (`styles.css`) and `T009` (`build.test.ts`) can run in parallel before/alongside `T008` (`index.html`).
- **Phase 5 (US3):** `T013` (`404.html`), `T014` (`robots.txt` + `sitemap.xml`), and `T015` (`gen-og-image.ts` + `og-image.png`) all touch independent files and run in parallel.
- **Phase 6 (US4):** `T018` (`docs/DEPLOY.md` + `AGENTS.md`) and `T019` (`test-live.ts`) run in parallel.

### Parallel Example: User Story 3

```text
T013: Create calm Bedside Page not-found page in apps/site/src/404.html
T014: Create apps/site/src/robots.txt and apps/site/src/sitemap.xml
T015: Write apps/site/scripts/gen-og-image.ts and generate apps/site/src/og-image.png
```

---

## Implementation Strategy

### MVP First (Local build + User Stories 1, 2, 3 together for PR #1)

1. Complete Phase 1 (Setup) and Phase 2 (Foundational).
2. Complete Phase 3 (`US1` core page + unit & Playwright/axe tests) — **MVP checkpoint**: verify `/` locally in light/dark and 1440/390.
3. Complete `T011` (`US2` Diaspora case study checks) and Phase 5 (`US3` `404.html`, `robots.txt`, `sitemap.xml`, `og-image.png`, preview checks).
4. Complete `T018`–`T019` (`US4` docs & live probe) and `T022` (full workspace lint/typecheck/tests).
5. Merge PR #1 to `main` and deploy `longshelf.org` (`T020`–`T021`).

### Stage 2 Follow-Up (PR #2, strictly after `longshelf.org` is live)

1. Complete `T012` (`SiteFooter.svelte` public footer update for `diaspora.longshelf.org`), verify 390 px layout and `apps/web` tests, merge PR #2 to `main`, and run `pnpm run deploy:showcase`.
2. Close out `T023` (`docs/PLAN.md` and `design-mocks/README.md`).
