# Research: Public promo site at longshelf.org

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-16

Decisions backing [plan.md](plan.md). Every external claim carries a source or is marked `ASSUMPTION`.

## R1. Static hosting and deployment isolation

- **Decision:** Deploy `apps/site` as a standalone static-only Cloudflare Workers Static Assets project (`wrangler.jsonc` with `assets.directory = "./dist"`, `assets.not_found_handling = "404-page"`, `workers_dev = false`, custom domain `longshelf.org`, and no `main` Worker script).
- **Rationale:**
  - Serving static assets without a Worker script requires zero Worker invocations; Cloudflare's Workers Static Assets pricing documents static asset requests as free and unlimited on the Free plan ([Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/), [Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/)).
  - `not_found_handling: "404-page"` serves `dist/404.html` with an HTTP `404` status for unknown paths without writing routing code ([Cloudflare Static Assets Routing](https://developers.cloudflare.com/workers/static-assets/routing/)).
  - Complete operational isolation: no D1, R2, or Cloudflare Access bindings, zero impact on `library.longshelf.app` or `diaspora.longshelf.org`, and uses the same `wrangler` 4 CLI already pinned in the workspace (`apps/web/package.json`).
- **Alternatives considered:**
  - *Route inside `apps/web`*: rejected because it couples promo-site edits to the SvelteKit app build and Worker deploys, contradicting FR-018 and the Calm Council recommendation (2026-12-15).
  - *Cloudflare Pages*: rejected because Cloudflare already treats Workers Static Assets as the unified Wrangler-managed path, and keeping everything in `wrangler.jsonc` matches Longshelf's existing deploy tooling.

## R2. Apex domain coexistence with Cloudflare Email Routing

- **Decision:** Bind `longshelf.org` as a Workers Custom Domain (`routes: [{ pattern: "longshelf.org", custom_domain: true }]`) alongside existing Cloudflare Email Routing (`takedown@longshelf.org`, cited in `apps/web/wrangler.showcase.jsonc`).
- **Rationale:** Cloudflare Workers Custom Domains manage proxied web traffic on the apex independently of DNS-only MX, SPF, and DKIM records used by Email Routing ([Cloudflare Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [Cloudflare Email Routing DNS](https://developers.cloudflare.com/email-routing/setup/email-routing-addresses/)).
- **Pre-launch verification (ASSUMPTION to confirm live):** Inspect the `longshelf.org` DNS zone before first deploy to ensure no conflicting apex `A`/`AAAA`/`CNAME` record blocks Custom Domain binding, and send a test email to `takedown@longshelf.org` after cutover (SC-006).

## R3. Build pipeline, shared tokens, and zero new dependencies

- **Decision:** Use plain semantic HTML, plain CSS, and a tiny Node 24 TypeScript build script (`apps/site/scripts/build.ts`) that assembles `apps/site/dist/` with zero frontend framework and zero new dependencies.
- **Rationale:**
  - Longshelf's single source of truth for Bedside Page design tokens is `packages/shared/src/tokens/index.ts`, which exports `tokens` and `tokensToCss(tokens)` (`packages/shared/src/tokens/to-css.ts`).
  - `tokensToCss` emits standard `:root`, `@media (prefers-color-scheme: dark)`, and `[data-theme]` custom properties followed by a Tailwind v4 `@theme inline` block (`to-css.ts` lines 48-83). The site build script writes `dist/tokens.css` from `packages/shared/src/tokens/index.ts` (dropping the `@theme inline` block, or calling a small plain-CSS helper in `packages/shared/src/tokens/to-css.ts`) so `apps/site` stays mathematically synced with `apps/web/DESIGN.md` without importing Tailwind.
  - Self-hosted fonts (`Literata-var.woff2`, `Literata-Italic-var.woff2`, `AtkinsonHyperlegibleNext-var.woff2`) copy straight from `apps/web/static/fonts/` at build time; favicons copy straight from `apps/web/static/`; the five vetted public-domain Standard Ebooks covers copy from `design-mocks/promo-covers/` (provenance verified via `impeccable embed-prompt --scan`).
- **Alternatives considered:**
  - *SvelteKit static adapter in `apps/site`*: rejected under the Subtraction Ladder (Principle IX) — one static HTML page and a 404 page do not earn a build framework.
  - *Hand-copied CSS variables*: rejected because token drift already surfaced during the Calm Council review (2026-12-15) and FR-016 forbids drifting from `apps/web/DESIGN.md`.

## R4. Favicons, head metadata, and link preview image (`og:image`)

- **Decision:** Copy Longshelf's existing production icon set from `apps/web/static/` (`favicon.ico`, `favicon.svg` with built-in dark-mode media query, and `apple-touch-icon.png`) into `dist/`, include `<meta name="theme-color">` (light `#f7f7f5`, dark `#1d1c1a`) and `<meta name="text-scale" content="scale">` matching `apps/web/src/app.html`, and ship a static `1200x630` Bedside Page preview card at `dist/og-image.png`.
- **Rationale:**
  - Reusing `apps/web/static/favicon.*` and `apple-touch-icon.png` keeps browser tabs, bookmarks, and home-screen icons identical across `longshelf.org`, `diaspora.longshelf.org`, and `library.longshelf.app` with zero extra artwork to maintain.
  - `apps/web/scripts/test-previews.ts` (spec 016 SC-005) checks every `<loc>` in `sitemap.xml` as WhatsApp against Meta's published link-preview rules (`</head>` within 300 KB; non-empty `og:title`, `og:description`, `og:url === base + path`; absolute `og:image` under 600 KB, >= 300 px wide, <= 4:1 ratio; each `<meta>` opens with `property=` or `name=`).
  - A crisp `1200x630` PNG (`~40-90 KB`, 1.9:1 ratio) rendered via existing Playwright from a clean local Bedside Page template satisfies WhatsApp, LinkedIn, Slack, and Open Graph simultaneously with zero new image libraries, and passes `pnpm --filter web test:previews https://longshelf.org` out of the box.
- **Alternatives considered:**
  - *Using one book cover as `og:image`*: rejected because Longshelf (not one book or Diaspora alone) is the subject of `longshelf.org` (FR-003), and a 2:3 vertical cover (`242x363`) fails Meta's 300 px width floor.

## R5. HTTP headers and caching (`_headers`)

- **Decision:** Ship a `dist/_headers` file parsed by Cloudflare Workers Static Assets ([Cloudflare Static Assets Headers](https://developers.cloudflare.com/workers/static-assets/headers/)).
- **Rationale:**
  - `/*`: `Cache-Control: public, max-age=0, must-revalidate` plus baseline security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`) so HTML copy updates appear immediately on deploy.
  - `/fonts/*`, `/covers/*`, `/favicon.svg`, `/favicon.ico`, `/apple-touch-icon.png`, `/og-image.png`: `Cache-Control: public, max-age=604800, stale-while-revalidate=86400` (7-day cache instead of `immutable`, because filenames are unhashed and replacing an asset should not pin stale bytes for a year).
- **Alternatives considered:**
  - *Content-hashed filenames*: unnecessary complexity for 9 static assets on a single-page site.

## R6. Updating Diaspora's footer credit link (FR-013)

- **Decision:** In a separate step strictly after `https://longshelf.org/` is live and verified, update `apps/web/src/lib/components/SiteFooter.svelte` so the public library branch (`{#if info}`) points "Longshelf" in the credit sentence to `https://longshelf.org/` and adds `Source code` (`href={REPO}`) to the public `<nav aria-label="Footer">`, leaving the private library branch (`{:else}`) untouched.
- **Rationale:**
  - Reading `apps/web/src/lib/components/SiteFooter.svelte` (lines 24-35) showed that on `diaspora.longshelf.org`, "Longshelf" in the credit sentence was previously the *only* link to the GitHub repository (`"Longshelf" in the sentence is its source code link, so the links fit one row on a phone`).
  - Pointing "Longshelf" to `https://longshelf.org/` without adding `Source code` to `<nav>` would drop the direct GitHub link on Diaspora; adding `Source code` to `<nav>` satisfies FR-013 verbatim. Phone wrapping at 390 px will be verified in Playwright (the nav already uses `flex-wrap: wrap` with `min-height: var(--r-target)`).
- **Alternatives considered:**
  - *Updating `SiteFooter.svelte` before `longshelf.org` deploys*: rejected by FR-013 (would point live Diaspora visitors to an unresolved domain).

## R7. Repository visibility and live link checks (SC-003)

- **Decision:** Include an automated link-resolution check in the pre-launch verification script and confirm `https://github.com/therealshakil/longshelf` is publicly accessible (`200`) before deploying `longshelf.org` publicly.
- **Rationale:** Every primary CTA and docs link on `longshelf.org` targets `github.com/therealshakil/longshelf` (ASSUMPTION in `spec.md`: visibility must be verified before launch).
