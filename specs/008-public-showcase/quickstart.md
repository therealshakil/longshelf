# Quickstart: checking spec 008 end to end

How to prove each story works. Contracts: [gate-and-ingest.md](contracts/gate-and-ingest.md),
[cli.md](contracts/cli.md). Data: [data-model.md](data-model.md).

## Prerequisites

- Node 24, pnpm via corepack, Calibre installed (`calibredb`, `ebook-convert`).
- The DocSouth ZIPs in `~/.local/share/longshelf/showcase-research/docsouth/`.
- For the deployed checks: the showcase deployment set up per DEPLOY.md (spec 008 section).

## 1. Fill a small showcase library (story 2, FR-020 to FR-024)

```sh
pnpm longshelf fill --library ~/Calibre\ Showcase --list docs/showcase/first-release.csv --dry-run
pnpm longshelf fill --library ~/Calibre\ Showcase --list docs/showcase/first-release.csv --only docsouth
pnpm longshelf fill --library ~/Calibre\ Showcase --list docs/showcase/first-release.csv --only docsouth
```

Expect: the dry run lists books and fetches nothing. The first real run adds the DocSouth books, each
with its cover and a `docsouth` identifier. The second run adds nothing and changes nothing
(SC-004a). Open the library in Calibre: Henry Box Brown's *Narrative* has the 1851 cover and the UNC
credit at the back.

Refusals to see once:
- `--library` pointing at the personal library: refused, nothing opened.
- Calibre open on the showcase library: refused with the plain message.

## 2. Targets and the library check (story 2 scenarios 3 and 6, SC-004b)

```sh
pnpm longshelf config set --target showcase library ~/Calibre\ Showcase
pnpm longshelf targets
```

On a preview with the test library, then the mirror e2e:
- Upload the showcase library to a mirror first filled from the test library: refused, exit 5,
  nothing changed.
- With Calibre switched to the showcase library, `pnpm longshelf library` still uploads the
  personal library (the `private` target names it).

## 3. Public reading (story 1, FR-004 to FR-008)

```sh
LONGSHELF_LIBRARY=public pnpm --filter web build
pnpm --filter web test:e2e   # includes the public-reading spec on a public build
```

Expect, in a private browser window with no cookies: the library, a book page and the reader open
with no sign-in; `/api/progress`, `/api/ai/*` and `/api/ingest/*` without the token are refused; no
cookie is set.

## 4. Live probe (SC-002)

```sh
pnpm --filter web test:access https://diaspora.longshelf.org --public
pnpm --filter web test:access https://library.longshelf.app
```

Expect: on the public library, reads succeed and every write path is refused; on the private
library, nothing is readable without signing in, as before.

## 5. Cost check (FR-016, SC-003)

Recorded in `docs/DEPLOY.md` before the site is public: the allowances used (shared with the
private library, research R1), expected traffic, behaviour at each limit, and the alert setup
(research R11). Test the resting page once by making the catalogue request fail in the e2e.

## 6. The owner's checks

- The mocks for About, the resting page, source credit and the public shell, approved before build
  (FR-018).
- The fill of all 451 books, then the upload to `diaspora.longshelf.org`, then a read on a phone.
