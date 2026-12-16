---
version: 1
slug: "design-mocks-promo-site-html"
primary_target: "design-mocks/promo-site.html"
related_targets: []
---

# Surface Brief — longshelf.org promo site

- **Scope:** Public single-page promo and portfolio site for `longshelf.org` (initial review mock at `design-mocks/promo-site.html`, ahead of Spec Kit spec and static `apps/site`).
- **Visitor mode:** Persuade (hiring leads and engineers first; readers and Calibre users second).
- **Approved comp:** `.impeccable/mocks/decision/longshelf-r2-system-sheet.png` (comp-led path, locked on the decision board).
- **Content & boundaries:** Longshelf itself leads; Longshelf Diaspora (`diaspora.longshelf.org`) is framed cleanly as a live public case study. No frozen catalogue counts; structural limits only (no accounts, no metadata editing, no replacing Calibre); plain-words voice; `Built by Shakil` links to GitHub, Longshelf source, and `calm` only, with no placeholders or availability note.

## Direction contract

**THESIS:** Longshelf's engineering architecture leads the page as a calm, hairline-ruled three-part system sheet (`Desktop stays truth`, `Free-tier cloud mirror`, `Calm offline reader`), refusing both a generic SaaS feature-card grid and a reader-storefront cover wall.

**OWN-WORLD:** Extends Longshelf's Bedside Page system (`apps/web/DESIGN.md`): warm grained paper (`--r-bg`), near-black ink (`--r-ink`), one oxblood accent (`--r-accent`) strictly for links, current place, and the Bookend mark, Literata display/headings, Atkinson Hyperlegible Next UI/body, 1px hairline dividers, zero content cards, zero kickers above headings, soft shadows only on real book covers, light and dark themes, zero decorative motion.

**STORY:** A hiring lead grasps within seconds that Shakil built a private, $0 Cloudflare Calibre mirror and offline PWA with disciplined specs and ADRs, sees it proven live by Longshelf Diaspora, understands how it builds on `calm`, and finds Shakil's links.

**FIRST VIEWPORT:** Quiet header (Bookend mark, `Longshelf`, `longshelf.org` left; `Source`, `Case study`, `calm`, `Shakil` right) over a 1px hairline. Left-aligned Literata display headline, one-line byline naming Shakil and $0 Cloudflare hosting, primary pill `View source on GitHub`, and outline pill `Try live example: Diaspora`. Mid-viewport three-column hairline pipeline (`Desktop stays truth`, `Free-tier cloud mirror`, `Calm offline reader`). Bottom edge opens `Live case study: Longshelf Diaspora` beside five real public-domain covers.

**FORM:** The Three-Part System Sheet (position 7 of 7 on the Longshelf-first grounded list), `seed:cb7ce69b4e5b0c49`.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
