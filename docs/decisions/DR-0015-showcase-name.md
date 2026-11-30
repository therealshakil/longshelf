# DR-0015: The public library is diaspora.longshelf.org

Status: **accepted** (owner, 2026-11-29). Applies to spec 008, the public showcase (first drafted as spec 007, with this decision as DR-0014).

## Context

Spec 008 left the showcase's public name and subdomain to the owner. The owner set its scope while
naming it: it is a complete library of its own for writers of African descent, with its own genres
and collections. Nothing unrelated will be added, so it is not a general public library with one
shelf. Names follow DR-0006: plain English, easy to spell. The owner does not want Swahili names.

## Options

| Option | What it means | Verdict |
|---|---|---|
| **diaspora.longshelf.org (chosen)** | Names what the library is; `.org` matches a free, non-commercial project | Plain, says what it is |
| diaspora.longshelf.app | Beside the private `library.longshelf.app` | `.app` is the hosted personal service |
| diaspora.longshelf.com | As first asked | `longshelf.com` isn't owned; it's for sale by a reseller (DR-0006) |
| commons, readingroom, stacks, open | A general public library, with this as its first collection | Rejected: the library is for this collection only |

## Decision

The public library lives at **`diaspora.longshelf.org`**. Both Longshelf domains are already
registered through Cloudflare (DR-0006), so the subdomain adds no cost.

## Challenger

**Strongest case against:** on its own, "diaspora" has older meanings, first of all the Jewish
diaspora, and "diaspora\*" is also an open-source social network. A visitor could be unsure what the
site holds.

**Ruling:** accept. The page names it plainly. The name on the page and the line beneath it are set
with the mocks (spec 008 FR-018), for example "Writers of African descent, in the public domain".

## Sources

- DR-0006 (domains owned, naming criteria).
- Owner answers, this session, 2026-11-29.
