# Contract: longshelf.org routes, metadata, and headers

Public static site served at `https://longshelf.org`. Isolated from `diaspora.longshelf.org` and `library.longshelf.app`.

## Routes

| Address | Status | Listed | Content without scripts |
| --- | --- | --- | --- |
| `/` | 200 | yes | Full single-page promo site matching `design-mocks/promo-site.html` (header, thesis, actions, 3-part pipeline, Diaspora case study with 5 real covers, How it's built ledger, Built on calm, Built by Shakil, footer) |
| `/404.html` or any unknown path (e.g. `/nonexistent`) | 404 | no | Calm Bedside Page "Page not found" notice with a clear link back to `https://longshelf.org/` |
| `/robots.txt` | 200 | no | Allows standard crawling, points to `https://longshelf.org/sitemap.xml`, includes search-yes / training-no preference consistent with Spec 016 |
| `/sitemap.xml` | 200 | no | Valid XML sitemap listing `<loc>https://longshelf.org/</loc>` only |
| `/tokens.css`, `/styles.css` | 200 | no | Generated Bedside Page CSS tokens (from `packages/shared/src/tokens`) and page stylesheet |
| `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png` | 200 | no | Shared Longshelf Bookend icons copied from `apps/web/static/` |
| `/og-image.png` | 200 | no | `1200x630` PNG preview card (< 600 KB) for Open Graph and chat apps |
| `/fonts/*.woff2` | 200 | no | Self-hosted `Literata` (regular, italic) and `Atkinson Hyperlegible Next` variable fonts |
| `/covers/*.png` | 200 | no | Five public-domain Standard Ebooks covers (`cover-dubois`, `cover-douglass`, `cover-larsen`, `cover-hughes`, `cover-toomer`) |

## Required `<head>` metadata on `/`

Every tag opens with `property=` or `name=` (so `apps/web/scripts/test-previews.ts` and Meta/WhatsApp parsers read it cleanly), and `</head>` sits well within the first 300 KB:

- `<title>`: `Longshelf · A private cloud mirror and offline web reader for Calibre`
- `<meta name="description" content="...">`: plain one-sentence summary (no hype, no frozen counts)
- `<meta name="text-scale" content="scale">`
- `<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f7f7f5">`
- `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1d1c1a">`
- `<link rel="canonical" href="https://longshelf.org/">`
- `<link rel="icon" href="/favicon.ico" sizes="48x48">`
- `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`
- `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`
- `<meta property="og:type" content="website">`
- `<meta property="og:site_name" content="Longshelf">`
- `<meta property="og:url" content="https://longshelf.org/">`
- `<meta property="og:title" content="Longshelf · A private cloud mirror and offline web reader for Calibre">`
- `<meta property="og:description" content="...">`
- `<meta property="og:image" content="https://longshelf.org/og-image.png">`
- `<meta property="og:image:width" content="1200">`
- `<meta property="og:image:height" content="630">`
- `<meta property="og:image:alt" content="Longshelf: A private cloud mirror and offline web reader for Calibre">`
- `<meta name="twitter:card" content="summary_large_image">`

`404.html` carries the same favicons, `theme-color`, `text-scale`, `tokens.css`, `styles.css`, and `<meta name="robots" content="noindex">`.

## Response headers (`_headers`)

- `/*`:
  - `Cache-Control: public, max-age=0, must-revalidate`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: DENY`
- `/fonts/*`, `/covers/*`, `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`, `/og-image.png`:
  - `Cache-Control: public, max-age=604800, stale-while-revalidate=86400`

## Diaspora footer contract (Stage 2, after `longshelf.org` is live)

On `diaspora.longshelf.org` (`apps/web/src/lib/components/SiteFooter.svelte`, `{#if info}`):

- Credit sentence links `Longshelf` to `https://longshelf.org/`.
- `<nav aria-label="Footer">` retains `Library`, `About`, `Privacy`, `Takedown` (when configured), `E-readers`, and adds `Source code` linking to `https://github.com/therealshakil/longshelf`.
- Private library footer (`{:else}`) stays unchanged.
