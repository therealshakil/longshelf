# Implementation Plan: Public promo site at longshelf.org

**Branch**: `017-promo-site` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from [specs/017-promo-site/spec.md](spec.md) (locked 2026-12-16) and approved design mock [design-mocks/promo-site.html](../../design-mocks/promo-site.html).

## Summary

Ship `https://longshelf.org/` as a tiny, framework-free static site in `apps/site`, deployed independently on Cloudflare Workers Static Assets with zero Worker script, zero recurring cost ($0/month), and full Bedside Page token parity via `packages/shared/src/tokens`. The build script copies Longshelf's self-hosted fonts and shared favicons (`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`) directly from `apps/web/static/`, copies the five vetted public-domain Standard Ebooks covers from `design-mocks/promo-covers/`, and bundles a `1200x630` Bedside Page Open Graph preview image, `404.html`, `robots.txt`, `sitemap.xml`, and `_headers`. Once `https://longshelf.org/` is live and verified, a small follow-up change updates `diaspora.longshelf.org`'s footer credit in `SiteFooter.svelte` so "Longshelf" points to `https://longshelf.org/` while `Source code` stays linked to GitHub.

## Technical Context

**Language/Version**: TypeScript (Node 24 built-in TS execution for build/test scripts), plain HTML5, plain CSS, tiny progressive-enhancement script for manual theme toggle

**Primary Dependencies**: Existing workspace tools only (`@longshelf/shared`, `wrangler` 4.97, `vitest`, `@playwright/test`, `@axe-core/playwright`). Zero new runtime or build dependencies.

**Storage**: N/A (pure static site; no D1, no R2, no KV, no cookies)

**Testing**: Vitest unit checks on built output (`apps/site/scripts/build.test.ts`); Playwright + axe WCAG 2.2 AA & responsive checks against local `wrangler dev` (light/dark, 1440 px and 390 px, scripts on/off, 200% zoom, 404, favicons/images); existing `pnpm --filter web test:previews https://longshelf.org` live WhatsApp/Open Graph probe; outbound link check.

**Target Platform**: Cloudflare Workers Static Assets (scriptless deploy, `not_found_handling: "404-page"`, custom apex domain `longshelf.org`, `workers_dev: false`)

**Project Type**: Static promo website (`apps/site`) plus one targeted footer link update in `apps/web` (`SiteFooter.svelte`)

**Performance Goals**: Pure edge-cached static HTML/CSS/fonts/images; `</head>` well under 300 KB; `og-image.png` under 150 KB (Meta cap: 600 KB); 0 Worker script CPU ms.

**Constraints**: Zero new dependencies; $0/month hosting; complete isolation from `library.longshelf.app`, `diaspora.longshelf.org`, and `longshelf.org` Email Routing; strict `apps/web/DESIGN.md` Bedside Page faithfulness; zero frozen catalogue counts; zero placeholders; deploy only from `main` via PR.

**Scale/Scope**: 1 main page (`/`), 1 not-found page (`404.html`), `robots.txt`, `sitemap.xml`, `_headers`, 1 generated `og-image.png`, 3 shared favicons, 3 self-hosted font files, 5 public-domain book covers, plus 1 footer component update in `apps/web`.

## Order of work

1. **Token helper & `apps/site` scaffold.** Add a clean plain-CSS token export (omitting Tailwind's `@theme inline` block) or small filter in `packages/shared/src/tokens/to-css.ts`, create `apps/site/` (`package.json`, `wrangler.jsonc`, `scripts/build.ts`), and wire root `deploy:site` script.
2. **Site source, favicons, and `og-image.png`.** Port the approved [design-mocks/promo-site.html](../../design-mocks/promo-site.html) into `apps/site/src/` (`index.html`, `404.html`, `styles.css`, `robots.txt`, `sitemap.xml`, `_headers`), wire shared favicons (`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`), `theme-color`, `text-scale`, canonical, and Open Graph tags per [contracts/pages.md](contracts/pages.md), and generate `apps/site/src/og-image.png` (`1200x630`) deterministically using Playwright.
3. **Local verification.** Write Vitest build-output tests and Playwright + axe E2E tests (light/dark, 1440 px & 390 px, scripts on/off, 200% zoom, 404 status, favicons & covers loaded). Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm --filter site test:e2e`.
4. **Pre-launch checks & deploy `longshelf.org`.** Merge PR #1 (site + docs/DEPLOY.md note) to `main`. Verify `github.com/therealshakil/longshelf` is public and `longshelf.org` apex DNS has no conflicting record beside Email Routing MX/TXT. Run `pnpm run deploy:site`.
5. **Verify live.** Run `pnpm --filter web test:previews https://longshelf.org`, check `/`, `/nonexistent` (`404`), favicons, all outbound links, `diaspora.longshelf.org`, `test:access` on `library.longshelf.app`, and a test email to `takedown@longshelf.org`.
6. **Diaspora footer update (FR-013, strictly after step 5 passes).** Update `apps/web/src/lib/components/SiteFooter.svelte` (public branch only: `Longshelf` -> `https://longshelf.org/`, add `Source code` to `<nav>`), verify 390 px phone layout and existing `apps/web` tests, merge to `main`, and run `pnpm run deploy:showcase`.

## Decisions

- **D1. Standalone scriptless Workers Static Assets in `apps/site`** ([R1](research.md)). Free unlimited static requests ($0/month), automatic `404.html` with HTTP `404`, and total deploy isolation from both libraries.
- **D2. Plain HTML/CSS assembled by a Node 24 TypeScript script** ([R3](research.md)). Zero framework, zero new dependencies, and `tokens.css` generated straight from `packages/shared/src/tokens` so Bedside Page colours, typography, and spacing cannot drift.
- **D3. Shared favicons from `apps/web/static/` plus a static `1200x630` `og-image.png`** ([R4](research.md)). Consistent Bookend icons across all Longshelf properties (including dark-mode `favicon.svg`) and full compatibility with `apps/web/scripts/test-previews.ts`.
- **D4. Staged Diaspora footer update** ([R6](research.md)). `SiteFooter.svelte` updates only after `https://longshelf.org/` is live and passing probes, adding `Source code` to Diaspora's footer `<nav>` so GitHub remains one click away.
- **D5. No `data-model.md`.** Spec 017 stores no data and exposes no runtime API; all external surface guarantees live in [contracts/pages.md](contracts/pages.md).

## Constitution Check

*Checked before Phase 0 research and re-checked after Phase 1 design.*

| Principle | How this plan meets it |
| --- | --- |
| I. Calm & Low-Load | Preserves Bedside Page design tokens, system light/dark, reduced motion, 3 px focus rings, zero autoplay or decorative motion, zero cookies or banners. |
| II. Outcomes Over Ceremony | No framework boilerplate, no empty `data-model.md`, automated checks verify the real built site and live preview rules directly. |
| III. Dual Interface | Visitor view defined in `contracts/pages.md` and `promo-site.html`; operator view is four clean workspace commands (`build`, `preview`, `test:e2e`, `deploy:site`) documented in `quickstart.md` and `docs/DEPLOY.md`. |
| IV. What, Not How | Implementation stack (Cloudflare Workers Static Assets, Node 24 build script, Playwright/axe) lives here, keeping `spec.md` technology-agnostic. |
| V. Adopt Before Building | Adopts Cloudflare Workers Static Assets, standard Open Graph/sitemaps/robots, existing `packages/shared/src/tokens`, existing `apps/web/static/favicon.*`, and existing `apps/web/scripts/test-previews.ts`. |
| VI. Decisions Recorded | Architectural choices recorded in `research.md` and `plan.md`; uses existing Cloudflare/Wrangler stack (DR-0010), so no new DR is required. |
| VII. Challenger Before Locking | Direction passed a two-round cross-family Calm Council (2026-12-15) and an independent finish review before spec lock (2026-12-16). |
| VIII. Cite or Mark Assumption | Every Cloudflare Static Assets, Email Routing, and preview rule cites official docs or repo files; live DNS and GitHub visibility are explicitly marked as pre-deploy checks. |
| IX. Economy | Zero new dependencies, $0/month unlimited static requests, minimal build script. |
| X. Solo-Operable | One person builds, verifies, and deploys from a laptop with `pnpm run deploy:site`. |
| XI. Honest by Construction | Real public-domain covers with attribution, no frozen catalogue counts, no placeholders, no hidden tracking, explicit boundaries. |

**Gate: pass** (pre-research and post-design; zero violations).

## Project Structure

### Documentation (this feature)

```text
specs/017-promo-site/
├── spec.md              # Locked specification
├── plan.md              # This file
├── research.md          # Phase 0 research and decisions
├── quickstart.md        # Local and live validation runbook
├── contracts/
│   └── pages.md         # Routes, head/favicon/OG metadata, headers, Diaspora footer contract
├── checklists/
│   └── requirements.md  # Spec quality validation (16/16 passing)
└── tasks.md             # Phase 2 output (/speckit-tasks — not created yet)
```

### Source Code (repository root)

```text
packages/shared/src/tokens/
└── to-css.ts                            # Optional plain-CSS option (omit @theme inline for apps/site)

apps/site/                               # New standalone static promo site package
├── package.json                         # build, preview, test, test:e2e, deploy scripts (no new deps)
├── wrangler.jsonc                       # Scriptless static assets, 404-page, custom domain longshelf.org
├── scripts/
│   ├── build.ts                         # Generates dist/tokens.css + copies shared fonts, favicons, covers, src/*
│   ├── build.test.ts                    # Vitest verification of dist/ contract, tokens, links, zero placeholders
│   └── gen-og-image.ts                  # One-shot Playwright generator for 1200x630 Bedside Page og-image.png
├── src/
│   ├── index.html                       # Ported from approved design-mocks/promo-site.html + full head/favicon/OG tags
│   ├── 404.html                         # Calm Bedside Page not-found page with link back to /
│   ├── styles.css                       # Extracted Bedside Page promo styles (referencing tokens.css)
│   ├── og-image.png                     # Generated 1200x630 Open Graph / WhatsApp preview card
│   ├── robots.txt                       # Standard crawl allow + sitemap + search-yes/training-no preference
│   ├── sitemap.xml                      # Lists https://longshelf.org/
│   └── _headers                         # Cache-Control + baseline security headers
└── tests/
    └── promo-site.spec.ts               # Playwright + axe checks (light/dark, 1440/390, zoom, scripts off, 404, icons)

apps/web/src/lib/components/
└── SiteFooter.svelte                    # Stage 2 (after longshelf.org is live): public "Longshelf" -> longshelf.org + "Source code"

package.json                             # Add root "deploy:site" convenience script
docs/DEPLOY.md                           # Add short section for deploying longshelf.org
```

**Structure Decision**: `apps/site` sits cleanly under the existing `apps/*` workspace glob in `pnpm-workspace.yaml` with zero build framework, reusing `packages/shared/src/tokens`, `apps/web/static/{fonts,favicon.*,apple-touch-icon.png}`, `design-mocks/promo-covers/`, and `apps/web/scripts/test-previews.ts`.

## Risks

- **Repo visibility before launch:** All code/docs links point to `github.com/therealshakil/longshelf`. An automated pre-deploy link probe catches a private repo before cutover.
- **Apex DNS collision on `longshelf.org`:** An old `A`/`AAAA`/`CNAME` record on apex could block Workers Custom Domain binding. Checking the zone before `wrangler deploy` avoids surprises; MX/TXT records for `takedown@longshelf.org` are unaffected and re-tested after cutover.
- **Diaspora phone footer wrapping:** Adding `Source code` to `SiteFooter.svelte`'s public `<nav>` gives six short links on Diaspora; Playwright at 390 px verifies clean wrapping and 44 px tap targets before deploying `apps/web`.
- **Branch hygiene:** Working tree is currently on `calm-link` (2 commits ahead of `main`). Implementation must run on a clean `017-promo-site` branch cut after `calm-link` merges (or off `main` cleanly) and deploy only from `main`.
