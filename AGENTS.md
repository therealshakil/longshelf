# Longshelf

Private cloud mirror of a Calibre library, with a web reader (installable PWA, offline) and
two-way reading-progress sync. Single user per deployment.

Read `docs/DESIGN.md` before making architectural changes. `docs/PLAN.md` indexes the specs and holds the spike log;
record spike findings there. Per-feature tasks live in `specs/NNN-name/tasks.md`.

## Built on calm
Longshelf is built on [calm](https://github.com/therealshakil/calm). It takes three layers from calm:
- Method: specs first, and the owner locks. Spec Kit is how it's carried out here.
- Voice: `docs/calm-language.md`, `docs/specs/002-calm-markdown.md`.
- Mechanics: `docs/specs/007-cli-conventions.md`.

calm-ds is guidance, not binding (`PRODUCT.md`). Everything else is Longshelf's own: the constitution,
the principles below, and the look (`apps/web/DESIGN.md`). Where Longshelf's rules and calm's differ,
Longshelf's win: every change goes through a pull request, and deploys run only from main.

## Principles (in priority order)
1. Ease of long-term maintenance: few moving parts, few dependencies, web standards over plugins.
2. Calibre is the source of truth. Never write to `metadata.db` directly; writes go through `calibredb`.
3. The core is device-agnostic. Device specifics (e.g. Kobo) live in config or in an optional adapter.
4. Prefer established, human-maintained libraries. Ask before adding a dependency.
5. TypeScript everywhere. Plain SQL, no ORM.

## Stack
- Cloudflare Worker (SvelteKit + `@sveltejs/adapter-cloudflare`), D1, R2, Cloudflare Access for auth
- Svelte 5, Tailwind v4, shadcn-svelte (Bits UI), Lucide icons
- Dexie (IndexedDB), OPFS for downloaded books, SvelteKit native service worker
- foliate-js (Readest's fork, DR-0017) as a pinned git submodule in `vendor/`, wrapped by one `Reader.svelte` adapter
- `longshelf` CLI: Node 24, built-in `node:sqlite`; Linux and macOS
- Zod for the API contract (`packages/shared`), Vitest (+ `@cloudflare/vitest-pool-workers`), Playwright

## Workflow
Work goes through Spec Kit: `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
The Longshelf principles above are project-specific and sit alongside the constitution.

## Commands
Run from the repo root (pnpm 12 via corepack, Node 24):
- `pnpm install`: install workspace deps (build scripts are allow-listed in `pnpm-workspace.yaml`)
- `pnpm dev`: SvelteKit dev server (`apps/web`)
- `pnpm dev:calibre`: dev server on your local Calibre library, read-only with AI off (DR-0009). Set `LONGSHELF_CALIBRE_LIBRARY` to choose a library
- `pnpm test`: Vitest unit tests (all packages)
- `pnpm test:e2e`: Playwright + axe (builds and previews with wrangler on a free port, never reusing a running server). Includes the offline smoke test: download a book, go offline, read it (spec 004)
- `pnpm test:e2e:mirror`: e2e on a mirror build, seeded by the `longshelf` CLI with the test library (spec 003). On demand, never part of build, push or deploy
- `pnpm test:a11y`: full accessibility matrix (about 5.5 minutes), on demand before a release. Never part of build, push or deploy
- `pnpm design:compare`: on-demand screenshots of each page beside its mock; filter with `--only`, `--widths`, `--themes`. Never part of build, push or deploy
- `pnpm lint`: Prettier + ESLint
- `pnpm typecheck`: svelte-check / tsc
- `pnpm longshelf library [--dry-run]`: upload the Calibre library to the mirror; `pnpm longshelf config set|show` (spec 003)
- `pnpm --filter web test:access <url>`: live probe that nothing is readable without signing in (spec 003 SC-004)
- `pnpm --filter web test:previews <url> [--only /path]`: every sitemap page asked for as WhatsApp, against Meta's link-preview rules (spec 016 SC-005). On demand
- `pnpm run deploy`: build, apply D1 migrations remotely, deploy the Worker and the lookups Worker (DR-0010, DR-0014). Not `pnpm deploy`, which is a pnpm built-in. Setup steps: `docs/DEPLOY.md` (spec 003)
- `pnpm run deploy:site`: build and deploy the standalone static promo site at `longshelf.org` (`apps/site`, spec 017). Preview locally with `pnpm --filter site preview`; check live with `pnpm --filter site test:live https://longshelf.org`

SvelteKit 3 uses `#lib/...` imports (package.json `imports`), not `$lib`.
