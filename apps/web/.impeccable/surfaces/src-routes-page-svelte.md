---
version: 3
slug: "src-routes-page-svelte"
primary_target: "src/routes/+page.svelte"
related_targets: ["src/routes/library/authors/[id]", "src/routes/library/shelf/[kind]/[id]"]
---

# The Library is home

Scope: `/` (Operate), the one front page for both libraries (spec 011, DR-0016). `/library` redirects here. Author and shelf pages keep their own addresses and the earlier library brief's world.
Audience and job: the owner picking up a book, or finding one that isn't in progress; on a public library, a visitor finding something to read.
Constraints: WCAG 2.2 AA, a 3px focus ring, light and dark, no decorative motion, sizes in rem.
Approved design: `design-mocks/library-home.html` (owner, live review 2026-12-05). It is the composition the build matches.

## Direction contract

THESIS: one calm page. What you're reading is a few quiet rows; then one shelf of every book, in the order you choose. Refuses a separate dashboard home and the same book listed twice.
FIRST VIEWPORT: header (wordmark, no nav on the owner's library, Library · About on a public one, a 20rem "Search" field, the update icon only within 7 days of an update). Owner: Reading, three bar-only rows with a grey Kobo tick, then "N more". Public: the library's line and count with a link to About, then Continuing once a visitor has started a book. Then the tabs: owner Books · Writers · Collections · Genres · News & magazines · Downloaded; public Collections first. Empty tabs are left out.
BOOKS: Read next folded to one line at the top (owner, AI on; title and author only). A quiet word switch, Recent · Title · Author, and grid or list icons; chosen is ink with an oxblood underline; both remembered per device. Groups: This week then months, or letters. A scrubber rail (years and month marks under Recent) and a corner back-to-top button appear once the tabs scroll away.
WRITERS: a list with portraits or initials plates, grouped by surname letter, with the same rail.
QUIET: statuses on covers at normal weight, Finished muted; no reason lines on the front page.
