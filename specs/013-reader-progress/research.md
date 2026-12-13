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

The public library was counted later, in R7.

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

# Planning research (2026-12-12)

Measured on the live public library (Cane and Equiano, at 360px and 1280px) and on both Calibre
libraries on disk.

## R5. Counting locations from the text

- **Decision**: work out the location from the start of the visible text, with the engine's
  `getCFIProgress`, not from the scroll position it reports on each turn.
- **Rationale**: the same place gave the same number at both widths in all six tries. The reported
  position differed by one in one of them, because it depends on layout. It took under 3 ms a time.
- **Alternatives**: the number the engine reports on each turn (simpler, but breaks SC-002); 1,000
  visible characters, as the W3C draft suggests (a second count beside the engine's, for no gain).

## R6. Turns left

- **Decision**: the engine's screen count for the file section, minus the current one, minus one.
- **Rationale**: in the five tries that ran to the end of a section it was exact. A sixth was stopped at
  150 turns. It counts screens, so a two-page spread is one turn.
- **When it's hidden**: in Scroll, and unless the section holds one chapter and the next chapter starts a
  new section (FR-006).

## R7. Print lists the engine skips

- **Finding**: the engine reads the older NCX print list only when the EPUB 3 contents is missing. Ten of
  the owner's 139 listed books are skipped this way. In the public library it's all of them: 146 of 441
  books (33%) carry a print list, every one in the NCX. This answers R1's open question.
- **Decision**: open the book with the engine's `makeBook`, and if it has no print list, read the NCX
  with the book's own `loadText` and hand the list over before the view opens. A file that won't parse
  counts as no list.
- **Alternatives**: patch the vendored engine (we'd carry the patch at every update, against DR-0017's
  aim); ask Readest to change it (worth doing, but not worth waiting for).

## R8. Trusting a print list

- **Decision**: use the list when it has at least two entries, at least half its links lead into the
  book, at most one label in ten repeats, and at most one number in ten goes backwards.
- **Checked** with a script on both libraries; the counts are in [quickstart.md](quickstart.md).
- **Labels**: brackets and a leading "Pg", "Page" or "p" are dropped. The total is the highest number.
- **After the last page** means a later file than the one holding the last listed page. Text in the same
  file after that page keeps its number, because the list doesn't say where the page ends.

## R9. Contents numbers

- **Decision**: work them out when Contents first opens, and keep them while the book is open.
- **Rationale**: all 57 entries in Cane took about 0.1 s. An entry that points at a whole file needs no
  parsing for a location. The number is measured from the first text at or after the entry, the same way
  as the line, so the two agree.
- **Timed while building** (2026-12-12): Middlemarch, 102 entries over 90 files, took 1.1 s on a laptop
  and about 5 s at a quarter of its speed. Nearly all of it is unpacking the files; counting takes 5 ms. So
  the list shows first and each number appears as it's found, from the top.

## R10. Landing on a number

- **Finding**: a screen holds several locations or parts of two pages, so going to 600 can open a screen
  that starts at 599.
- **Decision**: after a jump, the line shows the number asked for until the next turn. It's on the
  screen, so it's true.
- **Adopted from**: Readest aims for the middle of the location, which lands within one.

## R11. The key that shows the bars

- **Decision**: Escape, when no panel or box is open.
- **Rationale**: it's not a letter, so it can't clash with typing or voice control (WCAG 2.1.4), and it
  already means "step back" here.
