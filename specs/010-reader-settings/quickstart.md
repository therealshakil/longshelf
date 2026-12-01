# Quickstart: check the reader text settings

Run from the repository root (pnpm via corepack, Node 24).

## Automated

- `pnpm test`: settings parsing (old size indices map across, unknown values fall back), and
  `bookCss` for each setting in [the contract](contracts/text-sheet.md).
- `pnpm test:e2e`: the reader spec covers the sheet at 360px and 1280px (side, page visible, no row
  wider than the sheet), each setting reaching the book, Back to the defaults, axe in Paper, dark
  and Night, and a chosen font showing offline.

## By hand, on a phone

1. `pnpm dev`, open a sample book on a phone, or in a browser at 360px wide.
2. Tap Aa. Expected: the sheet rises from the bottom, and the page above it isn't dimmed.
3. Tap Larger text three times. Expected: the page grows each time, and the sheet shows 26 px.
4. Pick Garamond. Expected: the page changes to Garamond. In the network panel, only Garamond's
   files load. Opening the sheet earlier loaded only the small previews.
5. Open More settings and turn on Justify. Expected: even right edges, with hyphens on long words.
6. Set Weight to Bold and Letter spacing to Widest. Expected: heavier text, with wider gaps between
   letters and words.
7. Tap Back to the defaults. Expected: Literata, 20 px, Turn pages, and everything under More back
   to its default.
8. Pick Garamond again, go offline, reload the book. Expected: still Garamond.
9. Go offline and pick Gentium, which this device has never used. Expected: the page stays in Literata, and the sheet
   says "Gentium comes back when you're online."
