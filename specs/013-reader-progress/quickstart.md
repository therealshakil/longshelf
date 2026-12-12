# Quickstart: check the reader's progress

Run from the repository root (pnpm via corepack, Node 24).

## Automated

- `pnpm test`: the counting module (kinds, labels, totals, the trust rule, every row of the Go to table)
  and the new setting.
- `pnpm test:e2e`: the reader spec covers the line at 320, 360 and 1280px, turns left, Go to and back,
  Contents, the margin number, Escape, and axe in Paper, dark and Night. It needs one small test book
  with a print list and one with a broken list.

Expected words and roles: [the contract](contracts/reader-progress.md).

## Print lists in real books

Counted with a script on 2026-12-12. The module should agree when run on the same libraries.

| Library | Books | With a print list | Used | Not used |
|---|---|---|---|---|
| The owner's | 654 | 139 | 136 | 3 |
| Public | 441 | 146 | 146 | 0 |

## By hand, on a phone

1. Open a book with no print list. Tap the middle of the page. Expected: "Location N of T", turns left,
   a thin grey bar, the chapter name under the title, nothing in oxblood.
2. Turn a page. Expected: turns left goes down by one.
3. Change the text size. Expected: the location stays, and the turns left change.
4. Tap the place line, type a number, Go. Expected: that number shows, and "Back to location N" returns
   you to the same words.
5. Open Contents. Expected: a number beside each chapter. Pick one, and the line shows the same number,
   give or take one.
6. Open a book with print pages, with the list or a paper copy to hand. Check three pages.
   Expected: they match (SC-007).
7. In that book, go to the front matter, then the very end. Expected: "Page xii" or similar, then "After
   page N" in any notes or licence.
8. Turn on "Page or location while reading" and hide the bars. Expected: a small number below the text,
   and the text doesn't move when the bars come back.
9. With a keyboard, press Escape twice. Expected: the bars hide, then show.
10. Go offline with a downloaded book and repeat steps 4 and 5. Expected: the same.
