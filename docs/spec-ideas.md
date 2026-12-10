# Spec ideas

Rough ideas parked for a future spec. Nothing here is decided.

## Search autocomplete (2026-11-28)

The owner asked for "search autocomplete":
suggestions appearing as you type in the header search box, "Search your library".

What it might involve:

- Reuse MiniSearch's built-in `autoSuggest`, per DR-0008. No new dependency.
- The search box becomes a combobox, with full keyboard use (arrows, Enter, Escape) and screen-reader announcements.
- Works offline, from the same index the search page already builds in the browser.
- Follows spec 006: books not on the device are marked "Needs a connection", as in search results.
- Calm to watch: no flashing, and the list doesn't jump or reorder while you type.

Owner's answers (2026-11-28):

- Suggest books, authors and tags.
- Show small covers beside book suggestions (the spec 006 cover stand-in where there's none).

## Black periodicals in the public library (parked 2026-12-08)

The owner asked whether the periodicals found for In its time could be downloaded and shown in the
public library as news and magazines, as the private library shows them.
Parked until it's specced properly, as an amendment to spec 008.

Owner's brief (2026-12-08):

- Find as many Black periodicals in the public domain as there are, from across the diaspora (Africa, the US, the Caribbean, Britain, Canada and beyond), focused on English.
- Only then spec how they're shown.
- The search started 2026-12-08, on the owner's word; the scope widened from Africa and the US to the whole diaspora the same day.

Parked again 2026-12-08 after the search, on the owner's word; the spec comes next when it's picked up.

Search results, 2026-12-08: `docs/showcase/periodicals-sources.md` (18 runs ready, about 130 GB as scanned).

Known before the search (`docs/showcase/description-sources.md`, periodicals spike):

- The Crisis, 1910 to 1922: every issue as a PDF, through the Modernist Journals Project (Brown University's repository).
- The Colored American Magazine, 1900 to 1909: near-complete on the Internet Archive, PDF and full text.
- A.M.E. Church Review: some 1900s issues on the Internet Archive.
- Still to look for: Opportunity, The Messenger, The Voice of the Negro, Black newspapers, and African papers in English (for example the Gold Coast, Lagos and South African press).

What the spec will need to settle:

- The private library's News & magazines tab exists, but it's switched off for the public library.
- The issues are scanned PDFs; the reader opens EPUB only, so PDF reading (foliate-js has it) or download-only.
- Storage against R2's free 10 GB: measure the issues first.
- Where they sit on the public front page, with a mock and a live review before any code.
- Public-domain status per title and year: US works published before 1931; African titles by their own terms.
