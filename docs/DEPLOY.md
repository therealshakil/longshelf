# Deploying Longshelf

One person, one laptop, one Cloudflare account. Every step is a repository command or one
dashboard screen. Written for spec 003 (`specs/003-library-mirror/`). Decisions are in DR-0010.

## 1. Check the cost first (FR-025)

Expected recurring cost at about 700 books (3.5 GB): **$0 a month**. Everything fits Cloudflare's
free allowances. Check that these still hold before you start; if any page now shows a charge
for your size, stop.

| Service | Free allowance (read 2026-11-24) | Source |
|---|---|---|
| Workers | 100,000 requests a day, 10 ms CPU each | [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| R2 | 10 GB-month, 1 M writes and 10 M reads a month, free egress | [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |
| D1 | 5 M rows read and 100 k written a day, 500 MB per database | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) |
| Images | 5,000 unique transformations a month (fails rather than bills) | [Images pricing](https://developers.cloudflare.com/images/pricing/) |
| Workers AI | 10,000 neurons a day; Longshelf stops at 8,000 | [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) |
| Access | Free for up to 50 users (ASSUMPTION: not re-read on 2026-11-24) | [Zero Trust plans](https://www.cloudflare.com/plans/zero-trust-services/) |

R2 may ask for a payment method once, even on the free allowance.

The only possible fixed cost is **Workers Paid at $5 a month**, needed only if a request regularly
needs more than 10 ms of CPU. Longshelf is built to avoid it (spec 003 spike log in `docs/PLAN.md`).

## 2. Create the resources

From the repository root, with Node 24 and `pnpm install` done:

```sh
pnpm --filter web exec wrangler login
pnpm --filter web exec wrangler d1 create longshelf     # copy the id into apps/web/wrangler.jsonc
pnpm --filter web exec wrangler r2 bucket create longshelf
```

In `apps/web/wrangler.jsonc`, set `routes` to your own domain (the owner's is
`library.longshelf.app`). The domain must be a zone in the same Cloudflare account. workers.dev
stays off, so the domain is the only way in. Preview URLs are on only for PR previews, behind
their own Access app (section 7).

## 3. Deploy

```sh
pnpm run deploy
```

This builds the mirror app, applies D1 migrations to the live database, and deploys the Worker,
then the lookups Worker (below).
Use `pnpm run deploy`, not `pnpm deploy` (a pnpm built-in). Migrations only ever add, so the
version still serving keeps working; a failed deploy leaves it in place. Spec 004 adds one,
`0005_reading_place.sql` (reading places synced across devices); it runs with the deploy, with
no extra step.

Until step 4 is done, every request is refused with "Sign in to Longshelf to continue." That's
the Worker failing closed, not an error.

## 4. Lock it down with Cloudflare Access (US3)

In the [Cloudflare dashboard](https://dash.cloudflare.com):

1. **Workers & Pages → longshelf → Settings → Domains & Routes.** Next to your domain, choose
   **Enable Cloudflare Access** (or the Worker's **Access** tab → **Protect this Worker behind
   Access → All traffic**). If asked to set up Zero Trust, pick a team name and the **Free** plan.
2. **Manage Access app.** Keep one **Allow** policy with your email only. Set the application
   **session duration** to 1 month if offered (the Worker-level dialog stops at 7 days).
3. **[Zero Trust](https://one.dash.cloudflare.com) → Access → Service credentials → Service
   Tokens → Create.** Name it `longshelf-cli`. Copy the Client ID and Client Secret (shown once).
4. Back in the Access app → **Policies → Create new policy**: name `Upload command`, action
   **Service Auth**, include **Service Token** `longshelf-cli`. Add it to the app and save.
   Without it, the token is sent to the sign-in page like an anonymous request.
5. Give the Worker its three secrets. Read the team domain and AUD tag from the Access app's
   **Application values** (or from the `kid` in the sign-in redirect):

   ```sh
   cd apps/web
   pnpm exec wrangler secret put ACCESS_TEAM_DOMAIN   # e.g. yourteam.cloudflareaccess.com
   pnpm exec wrangler secret put ACCESS_AUD           # the app's AUD tag
   pnpm exec wrangler secret put CLI_CLIENT_ID        # the service token's Client ID
   ```

6. Configure the upload command on your laptop (stored with mode 0600):

   ```sh
   pnpm longshelf config set url https://library.example
   pnpm longshelf config set client-id <id>
   pnpm longshelf config set client-secret <secret>
   ```

**Rotate the upload key** (FR-017) without a redeploy: create a new service token, add it to the
`Upload command` policy, run `wrangler secret put CLI_CLIENT_ID` with its id, update the CLI
config, then delete the old token.

## 5. Prove nothing leaks (SC-004)

```sh
pnpm --filter web test:access https://library.example
```

Every route must send an anonymous visitor to sign-in, the upload key must reach only the upload
routes, and nothing may carry library data. Run it after every change to Access.

## 6. Upload your library

```sh
pnpm longshelf library --dry-run   # what would change
pnpm longshelf library
```

Run it again whenever Calibre changes. A run with nothing changed uploads nothing. If a run would
remove more than 10% of the mirror, it lists the books and asks first.

## The lookups Worker (spec 007, DR-0014)

A second, small Worker, `longshelf-lookups`, fills in author details and first-published years.
It runs every 5 minutes, makes at most 10 outside requests a run, and shares the app's D1 and R2.
It has no routes and workers.dev is off, so nothing can reach it from outside.
Its config is `apps/web/wrangler.lookups.jsonc`; `pnpm run deploy` deploys it after the app.

To watch a run:

```sh
pnpm --filter web exec wrangler tail -c wrangler.lookups.jsonc
```

It sends `Longshelf/<version> (+<contact>)` with every request. The contact defaults to the
repository URL; set `LOOKUPS_CONTACT` in its config to use your own.
Settings shows how it's doing and has its off switch, which removes what it fetched.
PR previews and the public showcase get no lookups Worker (spec 007 FR-013).

## A public library (spec 008)

A public library is the same app deployed a second time, with its own D1, R2 and upload key, in the
same Cloudflare account. Anyone can read it; only the upload command can change it. The first is
`diaspora.longshelf.org` (DR-0015). Its config is `apps/web/wrangler.showcase.jsonc`.

Before it's public, record the cost check in this file (spec 008 FR-016, task T036): it shares the
account's free daily limits with the private library (spec 008 research R1).

1. **Resources** (once):

   ```sh
   cd apps/web
   pnpm exec wrangler d1 create longshelf-diaspora
   pnpm exec wrangler r2 bucket create longshelf-diaspora
   ```

   Put the D1 id in `wrangler.showcase.jsonc` in place of `SET-FROM-T004`.

2. **Deploy:** `pnpm run deploy:showcase`. It builds with `LONGSHELF_LIBRARY=public`, applies the
   migrations to `longshelf-diaspora`, and deploys. `PUBLIC_READING` is `"1"` in that config only;
   any other value keeps the private rules, so nothing opens by accident.

3. **Access for uploads only.** First the token: Service credentials (in the sidebar beside
   Access applications, below), a new service token `longshelf-showcase-cli` (its own key, not the private library's).
   Then [Access applications](https://dash.cloudflare.com/?to=/:account/one/access-controls/apps) →
   Create new application → Self-hosted and private → Add public hostname: `diaspora` .
   `longshelf.org` / `api/ingest`. One policy: action **Service Auth**, include Service Token
   `longshelf-showcase-cli`. Don't put an Access app on the whole site: reading must stay open.
   Then the Worker's secrets. The team domain is on [Access settings](https://dash.cloudflare.com/?to=/:account/one/access-controls/settings);
   the AUD tag is under the app's **Additional settings**:

   ```sh
   pnpm exec wrangler secret put ACCESS_TEAM_DOMAIN -c wrangler.showcase.jsonc
   pnpm exec wrangler secret put ACCESS_AUD -c wrangler.showcase.jsonc
   pnpm exec wrangler secret put CLI_CLIENT_ID -c wrangler.showcase.jsonc
   ```

   The Worker checks the token itself and refuses uploads without it, even if Access is off.

4. **Its own Calibre library**, never your personal one. Fill it from the list, then point a target
   at it:

   ```sh
   pnpm longshelf fill --library ~/Calibre\ Showcase --list docs/showcase/first-release.csv --dry-run
   pnpm longshelf fill --library ~/Calibre\ Showcase --list docs/showcase/first-release.csv
   pnpm longshelf config set --target showcase url https://diaspora.longshelf.org
   pnpm longshelf config set --target showcase client-id <id>
   pnpm longshelf config set --target showcase client-secret <secret>
   pnpm longshelf config set --target showcase library ~/Calibre\ Showcase
   pnpm longshelf library --target showcase
   ```

   The fill goes one book at a time with a pause, so the first run takes a while. Run it again to
   pick up any that failed; books already in are skipped. Close Calibre, or switch it to another
   library, while it runs. Switch Calibre back to your own library before syncing the Kobo.

5. **Prove it:**

   ```sh
   pnpm --filter web test:access https://diaspora.longshelf.org --public --target showcase
   pnpm --filter web test:access https://library.longshelf.app
   ```

   The first checks that reads are open and every write is refused; the second that the private
   library is still closed.

6. **The OPDS feed (spec 009)** comes with the deploy: `/opds` for reading apps, and `/opds-feed`, the
   page the footer links to. Nothing to set up. Check it after each deploy:

   ```sh
   pnpm --filter web test:opds https://diaspora.longshelf.org
   ```

   It follows Newest, Authors and a search, downloads one EPUB and compares its size with the feed's,
   and checks every page against the OPDS 1.2 schema when `jing` is installed
   (`! pkexec apt install jing`).

   **Cost.** Feed traffic shares the account's 100,000 Worker requests a day with both libraries.
   Each feed page reads only its own rows and is cached until the next upload (or deploy), so a
   reading app paging through the library costs one request a page, and repeats cost less. Covers
   and book files are the same immutable routes the website uses. Measured on the live library
   (2026-12-10, spec 009 T001): a page of 25 books takes 1–5 ms of the 10 ms CPU limit, the authors
   list under 1 ms. The first search after Cloudflare starts a fresh Worker builds the search index
   in 14–32 ms; later searches take 2–5 ms. The owner accepted that occasional overrun (spec 009
   research R3); if Cloudflare ever stopped one, that search would fail once and work on a retry.

7. **Search engines (spec 016).** Every page carries its own title, text and link preview, but a new
   library is closed: each page says not to list it. Check it while it's closed:

   ```sh
   pnpm --filter web test:findable https://diaspora.longshelf.org
   ```

   **To open it,** set `LISTED_AT` in `wrangler.showcase.jsonc` to the library's address without
   `https://` (`diaspora.longshelf.org`), deploy, and run the check again with `--open`. It works only at
   that address, so previews and the private library stay closed.

   **To close it,** empty `LISTED_AT` and deploy. Pages say "don't list this" at once; search engines
   drop them as they come back, which can take weeks.

   **Cost.** A crawl of every page is about 600 requests of the 100,000 a day. Most pages take 1-5 ms of the
   10 ms CPU limit. Just after a deploy some go over: 16 of 200 sampled, 40 ms at most, and none failed
   (2026-12-14). Each is kept for an hour. A crawler that runs the app also
   fetches the catalogue and covers, so look at the requests chart a week after opening.

**Which library a mirror belongs to.** Every mirror remembers the Calibre library it was first filled
from and refuses uploads from any other (exit 5, naming both). Your private library records its own
on its next upload. To move a mirror to a different library on purpose, clear the record, then upload:

```sh
pnpm exec wrangler d1 execute longshelf-diaspora --remote -c wrangler.showcase.jsonc \
  --command "DELETE FROM mirror_identity"
```

The CLI never does this itself.

## Public promo site (`longshelf.org`, spec 017)

`apps/site` is a standalone, scriptless Cloudflare Workers Static Assets site at `https://longshelf.org/`.
It shares Bedside Page tokens (`packages/shared/src/tokens`), fonts, and favicons (`apps/web/static/`) at build time, with zero Worker invocations ($0/month, unlimited static requests) and complete isolation from `library.longshelf.app` and `diaspora.longshelf.org`.

1. **Preview and check locally:**

   ```sh
   pnpm --filter site build
   pnpm --filter site test
   pnpm --filter site preview
   pnpm --filter site test:e2e
   ```

2. **Pre-deploy DNS & repo checks:** confirm `https://github.com/therealshakil/longshelf` is public, and confirm the `longshelf.org` Cloudflare zone has no conflicting apex `A`/`AAAA`/`CNAME` record beside Email Routing's MX/TXT records (`takedown@longshelf.org`).

3. **Deploy from `main`:**

   ```sh
   pnpm run deploy:site
   ```

4. **Verify live:**

   ```sh
   pnpm --filter web test:previews https://longshelf.org
   pnpm --filter site test:live https://longshelf.org
   pnpm --filter web test:access https://library.longshelf.app
   ```

   Also open `https://diaspora.longshelf.org/` and send one test email to `takedown@longshelf.org` to confirm Email Routing and both libraries are unaffected.

## 7. PR previews and GitHub checks (DR-0012)

Every pull request is checked (lint, types, unit tests, build). Pull requests from branches in
this repository also get their own preview at `pr-<N>-longshelf.<subdomain>.workers.dev`, posted
as a PR comment. Previews use separate data: the `longshelf-preview` D1 database and R2 bucket,
filled with the licence-free test library. Production is never deployed from GitHub.

One-time setup:

1. **Preview data** (already done for the owner's account):

   ```sh
   cd apps/web
   pnpm exec wrangler d1 create longshelf-preview   # copy the id into wrangler.jsonc `previews`
                                                    # and wrangler.preview-migrations.jsonc
   pnpm exec wrangler r2 bucket create longshelf-preview
   ```

2. **API token.** [Cloudflare dashboard](https://dash.cloudflare.com/profile/api-tokens) →
   **Create Token** → template **Edit Cloudflare Workers**. Make sure the permissions include
   **Account → D1 → Edit** and **Account → Workers R2 Storage → Edit** (add them if missing).
   Account resources: your account only. Zone resources: your domain only.
3. **GitHub secrets** (from the repo root):

   ```sh
   gh secret set CLOUDFLARE_API_TOKEN     # paste the token
   gh secret set CLOUDFLARE_ACCOUNT_ID    # from `pnpm --filter web exec wrangler whoami`
   ```

4. **Turn on preview URLs.** `preview_urls` is `true` in `wrangler.jsonc`; it takes effect on the
   next `pnpm run deploy`, or straight away with `pnpm --filter web exec wrangler triggers deploy`
   (settings and routes only, no new code).
5. **Access for previews.** If the Worker's Access app is set to **All traffic** (section 4,
   step 1), it already covers previews and version URLs: same app, same AUD, same policies,
   including `Upload command`. Check: the sign-in redirect from a preview URL carries the same
   `kid` as the custom domain's. Only with **Custom domain only** do you need a second
   **Previews only** app with the same two policies.
6. **Preview secrets**, the same values as production (team domain, the app's AUD, the service
   token's Client ID). The base config applies only to previews created after it is set; give an
   existing preview the same values with `wrangler preview secret bulk <file> --name pr-<N>`.

   ```sh
   cd apps/web
   pnpm exec wrangler preview base-config secret put ACCESS_TEAM_DOMAIN
   pnpm exec wrangler preview base-config secret put ACCESS_AUD
   pnpm exec wrangler preview base-config secret put CLI_CLIENT_ID
   ```

7. **Seed the test library** once, after the first preview exists:

   ```sh
   LONGSHELF_URL=https://pr-<N>-longshelf.<subdomain>.workers.dev \
     pnpm longshelf library --library packages/sync-cli/test/fixtures/library
   ```

   If a failed attempt leaves the upload lock held, it expires after 2 hours; on the preview
   data only, clear it sooner with `pnpm exec wrangler d1 execute PREVIEW_DB --remote --config
   wrangler.preview-migrations.jsonc --command "DELETE FROM ingest_run"`.

8. **Prove nothing leaks:** `pnpm --filter web test:access <preview url>`. On workers.dev,
   Cloudflare sends `X-Robots-Tag: noindex` in place of the Worker's `noindex, nofollow`; the
   probe accepts that there only.

Each push to the pull request redeploys its preview; closing the pull request deletes it. The
data stays for the next one. Migrations are applied to the preview database before each preview.

## Local development

`pnpm dev` and the e2e tests reach Workers AI through Access with the same service token, read
from the CLI config. See `AGENTS.md` for every command.
