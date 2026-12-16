# Feature Specification: Public promo site at longshelf.org

**Feature Branch**: `017-promo-site`

**Created**: 2026-12-16

**Status**: Locked 2026-12-16 (owner)

**Input**: Owner, 2026-12-15 to 2026-12-16: public `longshelf.org` promo site introducing Longshelf, linking to `calm` and to the author as part of his public profile and portfolio. Hiring leads and engineers come first; Longshelf itself leads, with Longshelf Diaspora framed as a live public case study; single focused page extending Longshelf's Bedside Page visual system; no frozen catalogue counts; structural boundaries only; approved design mock at [design-mocks/promo-site.html](../../design-mocks/promo-site.html) with the availability/looking-for-work line left off; `Built by Shakil` carries GitHub, Longshelf source, and `calm` only (Q1: A); `diaspora.longshelf.org` footer credit updated to link "Longshelf" to `https://longshelf.org/` once live (Q2: A).

Direction and design record: Calm Council review (2026-12-15) and surface brief at [.impeccable/surfaces/design-mocks-promo-site-html.md](../../.impeccable/surfaces/design-mocks-promo-site-html.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A hiring lead or engineer evaluates Longshelf and its author (Priority: P1)

A hiring lead or engineering peer opens `longshelf.org` from a profile, application, or message. Within seconds they understand what Longshelf does (a private cloud mirror and offline web reader for Calibre libraries), see the three-part system overview, inspect factual engineering choices and deliberate boundaries, follow links to the source repository, architecture docs, and `calm`, and find who built it with clear profile links.

**Why this priority**: This is the primary reason `longshelf.org` exists (owner ruling, 2026-12-15). A single clear page must stand on its own as portfolio proof without feeling like marketing hype or an anonymous README.

**Independent Test**: Open `longshelf.org` on a desktop browser and a phone with no account and no prior knowledge of Longshelf. Within 10 seconds the visitor can name the product, its three-part architecture, its author, and open both the source repository and the live case study.

**Acceptance Scenarios**:

1. **Given** a visitor opens `longshelf.org` on desktop or phone, **When** the first screen loads, **Then** the product title, one-sentence summary naming the author, primary action to view the source repository, secondary action to try the live Diaspora example, and the three-part system overview are visible without scrolling past filler or banners.
2. **Given** the visitor reads further down the page, **When** they scan the architecture, `calm`, and author sections, **Then** every factual claim matches Longshelf's documented behaviour (`docs/DESIGN.md`, `PRODUCT.md`), deliberate scope boundaries are stated plainly, and every link opens a working destination.
3. **Given** the visitor prefers dark mode, reduced motion, larger browser text, or keyboard navigation, **When** they browse the page, **Then** the page respects their system preferences, remains readable at zoomed text sizes without horizontal overflow, and keeps a clear focus indicator on every interactive element.

---

### User Story 2 - A reader or Calibre user explores Longshelf and opens Diaspora (Priority: P1)

Someone who owns a Calibre library, or who arrives from a shared link or `diaspora.longshelf.org`, opens `longshelf.org` to understand what Longshelf is, try the live public library with zero sign-up, and see where to read the deployment guide for running their own copy.

**Why this priority**: The live public library (`diaspora.longshelf.org`) is Longshelf's strongest proof for both technical and non-technical visitors, and `longshelf.org` is the natural front door for the project.

**Independent Test**: Open `longshelf.org`, read the "Live case study: Longshelf Diaspora" section, and follow its links to `diaspora.longshelf.org`, its About page, and the self-hosting deployment guide.

**Acceptance Scenarios**:

1. **Given** a visitor reaches the case study section, **When** they inspect it, **Then** Longshelf Diaspora is clearly framed as a live public deployment of the same codebase, accompanied by verified public-domain book covers with source attribution and working links to the live library and its About page.
2. **Given** the visitor wants to run Longshelf for their own books, **When** they look for setup instructions, **Then** the page links directly to the repository's deployment guide without duplicating setup steps that could drift out of date.
3. **Given** the live Diaspora catalogue changes over time, **When** someone visits `longshelf.org`, **Then** no hardcoded book, writer, or language totals on `longshelf.org` contradict `diaspora.longshelf.org`.
4. **Given** a reader on `diaspora.longshelf.org` clicks "Longshelf" in the footer credit once `longshelf.org` is live, **When** the link opens, **Then** they arrive at `https://longshelf.org/`, while "Source code" still leads to GitHub.

---

### User Story 3 - Someone shares or finds longshelf.org in chat or search (Priority: P2)

A visitor or the author pastes `https://longshelf.org` into a messaging app, professional profile, or search engine. The link displays a clean title, accurate summary, and crisp preview image, and the page is readable even without running scripts.

**Why this priority**: Portfolio links are shared constantly in chat apps, emails, and applications; a blank or broken preview weakens first impressions from day one.

**Independent Test**: Fetch `https://longshelf.org` with scripts disabled and test the URL with standard link-preview inspection checks. The full page text, links, canonical address, search metadata, and preview image are all present.

**Acceptance Scenarios**:

1. **Given** `https://longshelf.org` is shared in a messaging or social app, **When** the app requests the page preview, **Then** it receives the site title, a concise plain-language summary, and a valid preview image.
2. **Given** a crawler or visitor loads `longshelf.org` without running scripts, **When** the response arrives, **Then** all page content, navigation, covers, and links render cleanly and remain usable.
3. **Given** a visitor requests a non-existent path on `longshelf.org`, **When** the server answers, **Then** it returns a clear "not found" response and page rather than silently serving the home page.

---

### User Story 4 - The owner updates and deploys longshelf.org solo (Priority: P2)

The owner updates copy or profile links, checks visual appearance and accessibility locally, and deploys `longshelf.org` from `main` without touching or risking the private library (`library.longshelf.app`), the public library (`diaspora.longshelf.org`), or email forwarding on `longshelf.org`.

**Why this priority**: Dual-interface and solo-operable rules (Constitution Principles III and X) require operator upkeep to be simple, safe, and isolated.

**Independent Test**: Change one line of copy, run the local preview and automated accessibility/preview checks, deploy `longshelf.org`, and verify `diaspora.longshelf.org`, `library.longshelf.app`, and `takedown@longshelf.org` continue working unaffected.

**Acceptance Scenarios**:

1. **Given** the owner deploys an update to `longshelf.org`, **When** deployment completes, **Then** neither `diaspora.longshelf.org` nor `library.longshelf.app` is redeployed or interrupted, and existing email routing on `longshelf.org` continues working.
2. **Given** the owner updates Longshelf's visual tokens in the shared repository, **When** `longshelf.org` is rebuilt, **Then** it stays visually consistent with `apps/web/DESIGN.md` rather than drifting on copied colour or typography values.
3. **Given** the owner later decides to add or change profile links, **When** they edit the author section, **Then** it requires changing one clear content location and running one verification and deploy flow.

---

### Edge Cases

- **Scripts disabled or blocked**: All content, links, covers, and system light/dark theme adaptation still work; only the optional manual theme toggle in the footer requires scripts.
- **Very narrow or zoomed viewports (320 px to 390 px, or 200% browser zoom)**: Text wraps cleanly with zero horizontal page overflow; the five-cover strip scrolls smoothly within its own container without widening the page.
- **High-contrast or forced-colours mode**: Hairlines, buttons, focus indicators, and links remain distinguishable.
- **Unknown paths on `longshelf.org`** (for example `/nonexistent`): Answered with a proper not-found status and a plain link back to `longshelf.org`.
- **Source repository visibility**: If the Longshelf repository is private at deploy time, public links to source and docs would fail for visitors; public visibility must be verified before launch.
- **Zero-cost limit**: Public traffic to `longshelf.org` must not incur recurring monthly fees or eat into the daily database/storage budgets of `diaspora.longshelf.org` or `library.longshelf.app`.

## Requirements *(mandatory)*

### Functional Requirements

**Content & Product Truth**

- **FR-001**: The site MUST serve one focused public page at `https://longshelf.org/` introducing Longshelf as a private cloud mirror and offline web reader for Calibre libraries.
- **FR-002**: The page MUST match the approved structure and Bedside Page visual language in [design-mocks/promo-site.html](../../design-mocks/promo-site.html) and [apps/web/DESIGN.md](../../apps/web/DESIGN.md): quiet header with Bookend mark, opening thesis and primary actions, three-part system overview (`Desktop stays truth`, `Free-tier cloud mirror`, `Calm offline reader`), live case study (`Longshelf Diaspora`), `How it's built` architectural ledger, `Built on calm`, `Built by Shakil`, and quiet footer.
- **FR-003**: The page MUST lead with Longshelf itself and frame Longshelf Diaspora (`https://diaspora.longshelf.org/`) clearly as a live public case study, never as the sole product.
- **FR-004**: The page MUST NOT display hardcoded catalogue counts (book, writer, or language totals) that can drift out of date as Diaspora grows.
- **FR-005**: Every factual claim about Longshelf MUST match the repository's documented system (`docs/DESIGN.md`, `docs/PLAN.md`, `PRODUCT.md`), including naming both the web application and scheduled lookups worker, stating `$0` free-tier operation accurately, and stating deliberate boundaries plainly (single owner per private deployment, no visitor accounts, no tracking beyond basic visit counts, no in-browser metadata editing, no replacing Calibre).
- **FR-006**: The page MUST NOT include fabricated metrics, visitor counts, testimonials, hype, exclamation marks, or an open-to-roles/job-seeking availability banner (owner ruling, 2026-12-16).
- **FR-007**: The `Built on calm` section MUST explain how Longshelf inherits `calm`'s method, voice, and mechanics while keeping its own visual identity, and MUST link to `https://github.com/therealshakil/calm`.
- **FR-008**: The `Built by Shakil` section MUST credit Shakil plainly and link to `https://github.com/therealshakil`, `https://github.com/therealshakil/longshelf`, and `https://github.com/therealshakil/calm` only, with no extra profile placeholders (owner, 2026-12-16).
- **FR-009**: The five Diaspora case-study book covers MUST be verified public-domain covers with clear source attribution naming Standard Ebooks, Project Gutenberg, and Documenting the American South.

**Cross-Linking & Discoverability**

- **FR-010**: Every page address on `longshelf.org` MUST deliver full readable content, canonical address, title, plain-language summary, and link-preview metadata (including a valid preview image) without requiring scripts.
- **FR-011**: Unknown paths on `longshelf.org` MUST answer as not found with a calm recovery link back to `https://longshelf.org/`.
- **FR-012**: The site MUST allow search-engine indexing at `https://longshelf.org/` and publish a valid sitemap and crawler policy.
- **FR-013**: Once `https://longshelf.org/` is live, the footer credit on `diaspora.longshelf.org` MUST link "Longshelf" to `https://longshelf.org/` while keeping "Source code" linked to `https://github.com/therealshakil/longshelf` (owner, 2026-12-16). This update MUST happen only after `https://longshelf.org/` is verified live, and MUST NOT alter the private library's access or behaviour.

**Accessibility, Calm & Visual Consistency**

- **FR-014**: The site MUST meet WCAG 2.2 AA contrast and accessibility standards across both light and dark modes, with visible focus indicators, keyboard reachability for every interactive control, and comfortable touch targets (`>= 44 px` for primary controls, never under `24 px`).
- **FR-015**: The site MUST honour system light/dark colour scheme, `prefers-reduced-motion`, and browser text zoom without horizontal page overflow, and MUST NOT include decorative or autoplaying motion, cookies, or visitor tracking scripts.
- **FR-016**: The site MUST stay visually synced with Longshelf's Bedside Page tokens (`apps/web/DESIGN.md`) and self-host its typography so rendering does not depend on third-party font servers.
- **FR-017**: A manual light/dark theme toggle in the footer MUST allow visitors to switch themes on demand when scripts are enabled, without breaking the page when scripts are off.

**Isolation, Cost & Operations**

- **FR-018**: `longshelf.org` MUST deploy and operate independently from `library.longshelf.app` and `diaspora.longshelf.org`, sharing no private credentials, library database, or book storage, and MUST preserve existing email routing on `longshelf.org`. Ongoing updates to `longshelf.org` MUST NOT require redeploying either library.
- **FR-019**: Running `longshelf.org` MUST stay at `$0` a month under normal traffic with zero new recurring vendor costs.
- **FR-020**: One operator MUST be able to preview locally, verify accessibility and link previews, and deploy `longshelf.org` from `main` in a single documented flow.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a 10-second first-impression review on desktop and mobile, a first-time technical visitor can accurately state what Longshelf is, identify Shakil as its author, and locate both the source repository and live Diaspora case study without scrolling past unrelated content.
- **SC-002**: The live page achieves zero automated accessibility violations across light and dark modes on both desktop (`1440 px`) and mobile (`390 px`) viewports, with zero horizontal overflow at `390 px` and `200%` text zoom.
- **SC-003**: Every external link on `longshelf.org` resolves successfully (`2xx`/`3xx`) before launch, zero placeholder text remains on the published page, and after launch the "Longshelf" footer link on `diaspora.longshelf.org` leads to `https://longshelf.org/` while "Source code" still opens GitHub.
- **SC-004**: Sharing `https://longshelf.org/` in messaging apps displays the page title, plain-language summary, and preview image cleanly, passing link-preview validation with scripts disabled.
- **SC-005**: Non-existent paths on `longshelf.org` return a not-found HTTP status (`404`) with a link back to home.
- **SC-006**: Ongoing monthly hosting cost for `longshelf.org` remains `$0`, and routine deploys of `longshelf.org` cause zero downtime or configuration changes to `library.longshelf.app`, `diaspora.longshelf.org`, or `takedown@longshelf.org` email forwarding.

## Assumptions

- `github.com/therealshakil/longshelf` will be public before `longshelf.org` is launched publicly (ASSUMPTION: repository visibility has not been checked via GitHub API yet; verify before launch).
- The `longshelf.org` domain zone is already managed in the owner's account with email routing active for `takedown@longshelf.org` (cited: `apps/web/wrangler.showcase.jsonc`), and attaching the apex web route does not conflict with existing MX records (ASSUMPTION: verify in DNS before cutting over).
- `longshelf.org` serves one single page (plus a not-found page and sitemap/crawler files); multi-page case studies or blog posts are deferred unless a concrete need arises.
- All five case-study covers in [design-mocks/promo-covers/](../../design-mocks/promo-covers/) come from Standard Ebooks public-domain editions already vetted in [design-mocks/README.md](../../design-mocks/README.md).
- Self-hosted fonts (`Literata` and `Atkinson Hyperlegible Next`, SIL OFL, already in `apps/web/static/fonts/`) remain the only web fonts used.

## Out of Scope

- Interactive embedded ebook reader or live Calibre demo inside `longshelf.org` (`diaspora.longshelf.org` already serves as the live zero-account specimen; Calm Council ruling, 2026-12-15).
- User accounts, contact forms, newsletter sign-ups, analytics cookies, or dynamic visitor counters.
- Multi-page portfolio site, blog, or full resume hosted on `longshelf.org` (Longshelf is one project in Shakil's broader public profile, not his entire personal site).
- Naming unbuilt roadmap items (such as Kobo USB sync or bookmarks) on the public promo page (owner ruling, 2026-12-16).
- Any change to the private library (`library.longshelf.app`).

## Constitution Check

1. **Serves:** I (calm, low-load Bedside Page surface honouring light/dark, reduced motion, and text zoom), III (defines both visitor and solo-operator views), IV (states required behaviour without binding implementation stack), IX ($0 recurring cost, lean single page), X (solo-operable preview, verification, and deploy), XI (honest boundaries, real public-domain covers, no hype or fabricated counts).
2. **Violates:** none.
3. **Subtracts:** no interactive widget, no frozen counts, no availability banner to rot over time, no accounts or forms, no third-party font or tracking requests.
4. **Calm:** quiet, scannable single page that puts the real work forward and lets the visitor read at their own pace.
