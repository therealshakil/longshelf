# Quickstart: checking that the library can be found

Answers: [contracts/pages.md](./contracts/pages.md). Data: [data-model.md](./data-model.md).

## On this laptop

1. `pnpm --filter web test`: addresses (rename, re-add, same name, reused number), summaries, escaping, which
   pages are listed, `robots.txt` for each build.
2. A public build seeded with the test library, read with scripts off: each page type has its own title, text
   and links, and no axe findings.
3. The same pages with scripts on: they look as before, the block is gone, and its facts match the page.
4. Offline: a downloaded book still opens, and no stray text shows.

## On the live site, still closed

`pnpm --filter web test:findable https://diaspora.longshelf.org` reads the site as a crawler that runs no scripts:

- every book, writer and shelf has its own title, summary and text (SC-001)
- all 122 old numbers lead to the right writer (SC-002)
- 20 made-up addresses are not found (SC-003)
- every page still says `noindex`

Then `test:access` on both libraries, and a book link and a writer link pasted into two chat apps (SC-005).

## After opening

- The same command with `--open`: listed pages have no `noindex`, the rest do, and the sitemap matches the
  library (SC-004).
- `test:access` on the private library: still closed (SC-006).
- Cloudflare's dashboard after a week: requests and rows read against the limits (SC-007).

## Closing it again

Empty `LISTED_AT` in `wrangler.showcase.jsonc`, merge and deploy. Every page says `noindex` at once. Pages
already listed drop out as search engines return to them.
