# Quickstart: verifying and deploying longshelf.org

Route and metadata contract: [contracts/pages.md](./contracts/pages.md). Research: [research.md](./research.md).

## Prerequisites

- Node 24 and pnpm 12 (`pnpm install` already run from repo root).
- Cloudflare account authenticated with `wrangler login`, with the `longshelf.org` zone present.
- `https://github.com/therealshakil/longshelf` confirmed public before cutting over `longshelf.org`.

## 1. Build and check locally

1. Build `apps/site` (generates `tokens.css` from `packages/shared/src/tokens`, copies shared fonts, favicons, and public-domain covers, and assembles `apps/site/dist/`):
   ```sh
   pnpm --filter site build
   ```
2. Run unit checks (file inventory, token parity, head metadata, sitemap/robots, zero placeholder or frozen-count strings):
   ```sh
   pnpm --filter site test
   ```
3. Preview locally on a free port via Wrangler static assets (`not_found_handling: "404-page"` active):
   ```sh
   pnpm --filter site preview
   ```
4. Run automated browser and accessibility checks (Playwright + axe in light and dark modes at `1440x900` and `390x844`, scripts on and off, `200%` text zoom, `404` on `/nonexistent`, favicon and cover load):
   ```sh
   pnpm --filter site test:e2e
   ```

## 2. Deploy `longshelf.org` (from `main`)

1. Inspect DNS on the `longshelf.org` Cloudflare zone to confirm no conflicting apex `A`/`AAAA`/`CNAME` record exists alongside Email Routing's MX/TXT records.
2. Deploy from `main`:
   ```sh
   pnpm run deploy:site
   ```
3. Verify live:
   - Link previews as WhatsApp (SC-004):
     ```sh
     pnpm --filter web test:previews https://longshelf.org
     ```
   - Live status & links check (SC-003, SC-005): confirm `/` returns `200`, `/nonexistent` returns `404` with link back to `/`, `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`, and `/og-image.png` return `200`, and every outbound link resolves `2xx`/`3xx`.
   - Isolation check (SC-006): confirm `https://diaspora.longshelf.org/` still loads, `pnpm --filter web test:access https://library.longshelf.app` still passes, and send one test email to `takedown@longshelf.org`.
   - Manual 10-second check (SC-001): share `https://longshelf.org/` in a chat app to inspect the live preview and run the 10-second comprehension check.

## 3. Update Diaspora's footer credit (FR-013, strictly after step 2 passes)

1. Deploy `apps/web` showcase build (`pnpm run deploy:showcase`) with the `SiteFooter.svelte` update linking "Longshelf" to `https://longshelf.org/` and keeping `Source code` linked to GitHub.
2. Open `https://diaspora.longshelf.org/` on desktop and a 390 px phone viewport and confirm both footer links work and wrap cleanly.
