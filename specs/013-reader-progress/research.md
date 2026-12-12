# Research: page-based reader progress

## R1. Print page lists in the owner's library (2026-12-12)

Read from the 654 EPUBs in the Calibre library.

- 139 (21%) carry a print page list: 108 in the EPUB 3 navigation file, 31 only in the older NCX file.
- 133 pass a first check on labels, order, links and length. Of the six that don't, two are unusable
  (every label is "i"; the only entry is a filename) and one has links my check couldn't resolve. The
  other three are short or unusual books whose lists look sound.
- 116 have roman front matter. 60 skip some numbers. 16 don't end on their highest number, often because
  the copyright page is listed last. Some Gutenberg labels read "[Pg 250]".
- About 11 have more than 5% of their text after the file that holds the last listed page.
- Counted pages (1,500 bytes) come to 1.39 times the print total at the median, 1.20 to 1.57 for the
  middle half.

Not checked: how many books in the public library carry a list.

## R2. How others name them

| Reader | Print numbers | Without them |
|---|---|---|
| Kindle | "Page in book" | "Location in book" |
| KOReader | "Publisher page numbers" | "Stable page numbers" |
| Readest | "Reference Pages" | "Page Number" |

- [Kindle page numbers and locations](https://www.howtogeek.com/715778/how-to-see-a-books-page-number-on-amazon-kindle/)
- [KOReader `readerpagemap.lua`](https://github.com/koreader/koreader/blob/master/frontend/apps/reader/modules/readerpagemap.lua)
- [Readest `progress.ts`](https://github.com/readest/readest/blob/main/apps/readest-app/src/utils/progress.ts):
  same engine as ours; its total is the highest numeric label, for the same reason as R1.
- [EPUB Locators, W3C editors' draft](https://w3c.github.io/epub-specs/epub33/locators/): use the book's
  list where there is one, else calculate one page per 1,000 visible characters (number to be decided).
  It says readers should see no difference between the two. The owner chose to name them differently.

**Kobo** (added after the council): store books use Kobo's own count. Ordinary EPUBs use the book's page
list, or a page for about every 1,024 characters. I found no label telling the reader which kind it is.
This comes from [MobileRead threads](https://www.mobileread.com/forums/showthread.php?t=352446), some
years old, and hasn't been checked on a Kobo.

## R3. Council (2026-12-12)

Five seats, two rounds. Gemini (through agy): Contrarian, Executor. Claude: First-principles, Subtractor,
ND/User.

- **Round one** split on the name. Three seats: "Page" for print and "Location" for counted, as Kindle
  does. Two seats: "Print page" for print and "Page" for counted.
- **Round two** added the owner's words, "page based progress as primary", and the approved mock, which
  says "Page" for a counted book. All five then backed "Print page" and "Page": "Location" would sit on
  79% of the library.
- **Caution:** those facts came from the Chair between rounds, so the agreement is weaker than five
  independent votes.
- **Agreed throughout:** keep 1,500 bytes; show roman numbers as they are; the total is the highest
  number; never mix kinds in one book; fall back silently.
- **Cost accepted:** a counted "Page 412" could be quoted as if it were a print page. The line in
  Contents is there for that.

## R4. Owner's decision (2026-12-12)

After the council and a look at Kindle and Kobo, the owner chose Kindle's names: "Page 212 of 358" for
print pages, "Location 412 of 1,340" for counted ones. This replaces the council's "Print page" and
"Page", and it removes the cost R3 accepted, since "Page" now always means a print page. Everything the
council agreed throughout still stands. A location here is 1,500 bytes; the number won't match Kindle's.
