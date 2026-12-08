# Descriptions and context for the public library: sources

Research and a calm council, 2026-12-07.
Advisory: the owner locks.

## The question

How should the remaining 315 Gutenberg and DocSouth books get descriptions and context,
thinking like a museum or research library?
They come to about 290 distinct titles: 115 Dumas volumes, 12 Pushkin, 7 Machado de Assis
and 231 English books.

The owner's terms are human-written sources only, no AI-written or machine summaries,
and any reusable licence with credit.
Historic public-domain sources are welcome for background on the book, its period and its reception.

Already done: 79 adapted Wikipedia introductions (CC BY-SA, credited)
and 47 Standard Ebooks descriptions (CC0).

## What the research found

| Source | Terms | Verdict |
| --- | --- | --- |
| The book's own front matter (EPUB) | Public domain | Usable now; see the caution below |
| Wikipedia, English | CC BY-SA 4.0 | In use; 84 of 394 matched |
| Wikipedia, other languages | CC BY-SA 4.0 | Only with a human translation |
| DocSouth summaries | Site terms: private or classroom use | Ask UNC Library first |
| DPLA descriptions | CC0 | Promising; yield unchecked |
| Open Library descriptions | CC0, provenance unclear | Out: the Equiano one copies Wikipedia |
| Gutenberg summaries | AI-generated | Out |
| Brawley, Simmons, Wells Brown, The Crisis | Public domain (pre-1930 US) | Period voices, quoted and dated |
| Appletons' Cyclopaedia | Public domain | Out: known fictitious entries |
| Smithsonian Open Access | CC0 | Context images and records, not book text |

DocSouth's summaries are the best scholarly text found.
The archived Jacobs summary is about 5,000 characters, signed by a named scholar, with works consulted.
The site closed in March 2026 and the pages survive on the Wayback Machine,
but its terms cover private and classroom use only, so a public site needs permission
from the UNC University Library (wilsonlibrary@unc.edu).

Sources:
[DocSouth copyright statement](https://docsouth.unc.edu/permission/copyright.html) ·
[DocSouth Data](https://docsouth.unc.edu/docsouthdata/) ·
[DPLA metadata, CC0](https://pro.dp.la/hubs/metadata-application-profile) ·
[Open Library licensing](https://openlibrary.org/help/faq/using) ·
[Gutenberg's AI summaries](https://www.gutenbergnews.org/2025/pg-monthly-newsletter-april-june-2025) ·
[Brawley on Gutenberg](https://www.gutenberg.org/ebooks/35063) ·
[Men of Mark on HathiTrust](https://catalog.hathitrust.org/Record/100322621) ·
[The Crisis on the Modernist Journals Project](https://modjourn.org/journal/crisis/) ·
[1911 Britannica on Wikisource](https://en.wikisource.org/wiki/Wikisource:WikiProject_1911_Encyclop%C3%A6dia_Britannica) ·
[Appletons' Cyclopaedia](https://en.wikipedia.org/wiki/Appletons%27_Cyclop%C3%A6dia_of_American_Biography) ·
[Smithsonian Open Access](https://www.si.edu/openaccess/devtools) ·
[Smithsonian interpretive writing guide](https://exhibits.si.edu/wp-content/uploads/2021/09/SI-Guide-to-Interpretive-Writing-for-Exhibitions.pdf).

## The council

Five advisors on different models, researched independently, then cross-reviewed anonymously.

- **Subtractor:** the book's own front matter first; no new fetch pipelines yet. Moved to asking UNC once the signed summary turned up.
- **Contrarian:** four layers on 290 books is about 1,160 curated passages, the overwork to avoid. Choosing an excerpt is framing: a period voice quoted bare speaks for the site.
- **First-principles:** visitors need orientation, which libraries split into fields: an edition record, a summary, a short context label, and one site-wide statement on harmful language. Quote and credit; don't paraphrase.
- **Visitor lens:** two or three true lines, then the book. Every layer is optional, and a book with only its edition record is complete. Never show "no description yet".
- **Executor:** curation, not writing; most of the yield is already held. Start with front matter on about 20 English titles, dry run first.

All five landed on the same core: optional layers, quote don't paraphrase, one site-wide statement, honest blanks.
They split on AI translation of a human-written intro: three said no, two called it the owner's decision.

## Blind spots

The council converged fast, and easy agreement deserves a second look.

**The front matter isn't neutral.**
Many slave narratives open with a white sponsor's preface vouching for the author:
Lydia Maria Child for Jacobs, Garrison and Phillips for Douglass.
Scholars call these authenticating documents.
Using one as the book's description would put a white sponsor's voice above the author's.
So the author's own preface comes first,
and a sponsor's introduction is quoted only when labelled as what it is.

**The brief asked for breadth, and the room narrowed anyway.**
The owner asked not to narrow to a few sources and to use historic sources for period and reception.
The council drifted to "front matter plus Wikipedia".
The richer seam is Black contemporaries writing about these books:
Brawley (1918 and 1921), William Wells Brown's The Black Man (1863), Simmons's Men of Mark (1887),
reviews in The Crisis (1910 to 1927), and Braithwaite's annual essays.
These centre Black critical voices and are public domain.

**Translations don't need translating.**
Most Dumas, Pushkin and Machado editions are translations of works that already have English Wikipedia articles.
Wikidata links each edition to its work, so the matcher can reach the English article without translating anything.
The French Monte-Cristo missed its match today only because the search used the French title.

## Recommendation

Layers, each optional and each with its own named source:

1. **About this edition:** from the data; it exists already as the Edition table.
2. **About the book:** Wikipedia (English, reached through the Wikidata work), Standard Ebooks,
   DocSouth summaries if UNC agrees, and DPLA where a library wrote one.
3. **In its time:** dated, credited quotations, as many as the record holds:
   the author's own preface, Black contemporaries' reviews and essays, period notices.
   A sponsor's preface is used only when labelled.
   Where a book has a lot, the book page is designed around it (owner, 2026-12-07),
   with a mock and a live review first.
   Layout chosen 2026-12-07, option B of [the mock](../../design-mocks/in-its-time.html):
   its own section after About, the first passage open, the rest behind one line that counts them.
   With no description, the voices take About's place.
   Each passage is a figure: the quotation, then who, the work, and how they stood to the book
   ("Writing in 1921, 92 years after the book appeared, looking back").
   No period-language line above the passages (owner).
   A credit can carry one short, sourced line where the authorship needs it,
   such as Keckley's "Edited by James Redpath" (owner, 2026-12-07).
   The 29 approved books are in `~/.local/share/longshelf/showcase-research/voices/choices.json`.
   The record is `docs/showcase/voices.json`, built by `apps/web/scripts/showcase-voices.ts`.
   Credit notes and their sources: Keckley, "Edited by James Redpath"
   ([Wikipedia, Elizabeth Keckley](https://en.wikipedia.org/wiki/Elizabeth_Keckley));
   Brawley's The Negro in Literature and Art, "Quoted from the revised edition of 1921":
   the quoted chapters are the 1918 edition's, its preface signed 1917 (content reviewer, 2026-12-08).
   Storage leaning, for the spec: a Calibre custom column holding JSON, read like genres and collections.
4. **One statement for the whole site,** on the About page:
   the books and the quoted voices are of their time, in their language.
   It's written once, by the owner.

Blank is complete.
Claude finds candidates and never writes prose.
The content reviewer checks the selection, and the owner approves on a review page, as on 6 December.

First slice, all two-way:

- **Mechanical:** extend the matcher to reach English articles through each edition's Wikidata work.
  This covers many translated Dumas, Pushkin and Machado volumes without new writing.
- **Curated:** about 20 English titles, each with the author's preface or a Brawley or Crisis passage.
- **One email:** ask UNC Library about the DocSouth summaries.

Confidence: medium-high on the layers and the sources; medium on the yield, which is still unmeasured.

## Verify queue

- DPLA: how many of the 290 titles have a library-written description.
- Brawley, Wells Brown and Simmons: which of our writers each one covers.
- The Crisis reviews: whether the Internet Archive's full-text search finds reviews of our titles.
- Braithwaite's essays: public-domain status by year.
- Wikidata: how many Dumas, Pushkin and Machado editions link to a work with an English article.
- UNC Library's answer on the summaries: asked 2026-12-07 (wilsonlibrary@unc.edu, all 34 DocSouth books).
- The harmful-language statements at NCSU and Yale, as models for ours.

## Settled by the owner

- **No AI translation** (2026-12-07), including of human-written text.
  Translated editions reach English sources through their Wikidata work.
- **No limit of one quotation** (2026-12-07).
  If the record is rich, the design makes room for it.
- **Passages in their own language** (2026-12-08): a French, Portuguese or Russian review is quoted
  as written, marked with its language so browsers offer to translate it.
  Still no AI translation by us.
- **Black contemporary sources only, for now** (2026-12-08): the Black press and Black writers of the
  time. White mainstream papers, Book Review Digest among them, are left out for now.

## Periodicals of the time (spike, 2026-12-08)

The owner asked whether periodicals and review magazines from public libraries could give more period voices.
A quick look, one request per source, to see what's open:

| Source | Holds | Access | Use |
| --- | --- | --- | --- |
| [Book Review Digest](https://archive.org/details/bookreviewdigest19128hwwi), 1905 to 1930 | Extracts from each book's reviews, naming paper and date | Internet Archive; the Boston Public Library's scans, not in copyright, full text | A finding aid. The 1912 volume quotes the New York Times (20 May 1912) on The Autobiography of an Ex-Colored Man, and The Dial and The Independent on Henson |
| [The Colored American Magazine](https://archive.org/search?query=title%3A%22colored+american+magazine%22), 1900 to 1909 | A Black monthly; Pauline Hopkins was literary editor 1900 to 1904 | Internet Archive, near-complete run | Reviews and notices of books of that decade |
| [The Crisis](https://modjourn.org/journal/crisis/), 1910 to 1922 | Du Bois's NAACP monthly, with book notices | Modernist Journals Project, every issue, US public domain | Reviews of the 1910s books |
| The A.M.E. Church Review | Some issues, 1900 to 1909 | Internet Archive (Payne Theological Seminary, Wellesley) | Occasional reviews |
| Chronicling America, Library of Congress | Newspapers, Black papers among them | Refuses automated requests from here (403) | Not used; a person can search it in a browser |
| HathiTrust full-text search | The Dial, The Nation and more | Refuses automated requests from here (403) | Not used |

Cautions:

- Most of Book Review Digest's papers are white and mainstream, and some extracts use the period's racist language. Left out for now: Black contemporary sources only (owner, 2026-12-08).
- A Book Review Digest extract is quoted as it appears there, credited to the paper and date, "as excerpted in Book Review Digest". Where the full review is open, it's quoted from the original instead.
- Reviews in other languages are quoted in their own language (owner, 2026-12-08).
- US works published before 1931 are in the public domain; later ones are left out.

## In its time, round two (2026-12-08)

Black contemporary sources only (owner). 53 more books, 62 passages, live the same day; 82 books in all.
The owner took the suggestions as they stood, after the content reviewer's findings were applied.

Books of the time quoted, all public domain:

- Gertrude Bustill Mossell, The Work of the Afro-American Woman (1894), and Bishop Benjamin F. Lee's introduction to it ([Gutenberg 79604](https://www.gutenberg.org/ebooks/79604)).
- James Weldon Johnson, preface to The Book of American Negro Poetry (1922), [Internet Archive scan](https://archive.org/details/bookofamericanne01john).
- William Stanley Braithwaite, "The Negro in American Literature", in The New Negro (1925), reprinted from The Crisis, [Internet Archive scan](https://archive.org/details/the-new-negro).
- Benjamin Brawley, A Social History of the American Negro (1921), beside his literary history.
- William Wells Brown, The Rising Son (1873), with Frederick Douglass on The Black Man as quoted in Alonzo D. Moore's memoir.
- Introductions by Black contemporaries, labelled as such: James McCune Smith, George L. Ruffin, Frederick Douglass (his 1892 letter in Southern Horrors), Henry Highland Garnet, Francis J. Grimké, Robert R. Moton, Benjamin F. Lee.
- 37 authors' own prefaces.

Left out, with the reason:

- White introductions and editors (Stowe, Max Eastman, Brander Matthews, the slave narratives' white editors), for now.
- Prefaces whose writer isn't confirmed: Violets, Two Colored Women, Homespun Heroines' foreword, Mattie Jackson, Louis Hughes, Kelly Miller's foreword to Gay's book, the Gift of Black Folk series foreword.
- Content reviewer findings: Scott's "preface" is Theodore Roosevelt's; Washington's Frederick Douglass is held to be ghostwritten; Nell's preface is mostly Whittier's words; Mossell's Equiano and Wheatley lines carry factual slips; Simmons on Dumas is truncated and the scan is garbled; Alonzo D. Moore's race is unconfirmed, so his line on Clotelle waits.
- Passages about a writer rather than the book (Johnson on Pushkin, Wells Brown on Dumas).
- Mossell is credited as Gertrude Bustill Mossell: "N. F." was her husband's initials (content reviewer).

Scanned texts are quoted with their mends listed on each passage; drop capitals printed in capitals read in sentence case.
