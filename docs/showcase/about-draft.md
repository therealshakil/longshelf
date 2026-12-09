# About page: rewrite draft

**Status:** approved by the owner, 2026-12-09.
The live page (`apps/web/src/routes/about/+page.svelte`) is unchanged until the wording is approved.

## Why

The owner's note: the copy sounds AI-written.
It's accurate, but nobody is speaking.
Each heading opens a tidy lecture, with lists of six and lines like "Every request is read and answered" that could sit on any site.

## What the research found

Five About pages read on 2026-12-09:
[Standard Ebooks ↗](https://standardebooks.org/about),
[Project Gutenberg ↗](https://www.gutenberg.org/about/),
[LibriVox ↗](https://librivox.org/pages/about-librivox/),
[The Public Domain Review ↗](https://publicdomainreview.org/about/)
and [Faded Page ↗](https://www.fadedpage.com/about.php).
DocSouth's didn't load.

The lines that read as written by a person share a few habits.
They name who did the work and when ("Michael Hart … invented eBooks in 1971").
They admit a limit plainly (LibriVox: "antiquated at best, offending at worst").
They allow a small aside ("the Internet Archive hosts our audio files (for free!)").
The boilerplate on the same pages is stacked adjectives, "dedicated to" mission lines, and labels like "volunteer-driven effort" instead of saying what happens.

None of the five says why a book was chosen.
A small collection can say that, and it's where this page can sound like itself.

## Draft

Facts checked against the Calibre library on 2026-12-09:
441 books, 122 writers, 9 languages (English 310, French 61, Finnish 33, Italian 17, Portuguese 14, then a few in Esperanto, Spanish, Russian and Dutch).
All 33 Finnish books are Dumas or Pushkin from Project Gutenberg.
Africa's one book is Sol Plaatje's.

> **About Longshelf Diaspora**
>
> 441 books by 122 writers of African descent, free to read here.
> The oldest are from the 1760s, the newest from the 1930s.
>
> **What's here**
>
> Some of the writers you'd expect: Phillis Wheatley, Frederick Douglass, W. E. B. Du Bois.
> Some you might not.
> Alexander Pushkin's great-grandfather was taken from Africa as a boy and raised at the Russian court.
> Alexandre Dumas's grandmother was enslaved in Saint-Domingue.
> Their books are here too, along with Machado de Assis and others from Europe and Latin America.
>
> Most books are in English, but not all.
> There are 33 in Finnish, all Dumas and Pushkin, because Finnish volunteers at Project Gutenberg made so many of them.
>
> Each book is by the person whose name is on it.
> Books that someone only edited or translated aren't included.
>
> Africa has one book so far: Sol Plaatje's *Native Life in South Africa*, from 1916.
> Few books by African writers from before 1931 have free editions yet.
> More will be added as they're found.
>
> **Why it's free**
>
> Everything here is out of copyright in the United States.
> Mostly that means it came out in 1930 or earlier.
> Each January, another year's books are added.
>
> Other countries can be stricter, often 70 years after the writer died.
> If you're outside the US, check your own rules before you reprint or share a book.
>
> **Where the books come from**
>
> Each book's page names its edition. There are three sources:
>
> - [Standard Ebooks](https://standardebooks.org): volunteers who proofread and typeset public-domain books with care, then give their work away.
> - [Project Gutenberg](https://www.gutenberg.org): the oldest of them, since 1971, with volunteer editions in dozens of languages.
> - [Documenting the American South](https://docsouth.unc.edu): texts from the University of North Carolina at Chapel Hill, under CC BY 4.0. The ebooks here were made from those texts.
>
> **If a book shouldn't be here**
>
> If you hold the rights to a book here, or think one shouldn't be here, write in with its title and why.
> You’ll get a reply.
>
> **Your privacy**
>
> No account, no cookies.
> Your place in a book stays in this browser and isn't sent anywhere.
> Cloudflare, which hosts the site, keeps its usual request logs.
>
> *This library runs on [Longshelf](https://github.com/therealshakil/longshelf), an open-source reader for Calibre libraries.*

## Decided

- **No speaker** (owner, 2026-12-09): the copy avoids "I" and "we". The specific details carry the voice.
- **Links** (owner, 2026-12-09): only the writers, the two relatives the copy mentions, and Longshelf and Calibre in the closing line link out. Everything else is plain text; the footer carries the site links.
- **Layout:** one column, the library's figures first in place of the opening sentence. Mock: `design-mocks/about.html`.
