# Research: Reader text settings

Spec: [spec.md](spec.md) (locked 2026-12-01). Background research (other readers, fonts, evidence):
[Reader findings](https://claude.ai/artifact/DWeYAhCT7AGTENpiGNBczY), 2026-12-01.

## R1. Where the new fonts live, so none downloads until chosen

**Decision**: the four new fonts go in `apps/web/static/reading-fonts/`, which the service worker
leaves out of the precached shell (the same way `/sample/` is left out). A new `fonts-v1` cache
answers `/reading-fonts/*` cache-first and stores a file the first time the book frame fetches
it. Literata and Atkinson stay in `static/fonts/` and stay precached, since the interface uses them.

**Rationale**: the service worker precaches every file in `static/` except `/sample/`
(`service-worker.ts`, `SHELL_FILES`). Putting the new fonts in `static/fonts/` would download about
1.5 MB on install, against FR-020 and SC-004. Cache-first after the first fetch gives FR-020's
"kept for offline" with no download step of its own.

**Alternatives considered**: precache everything (breaks FR-020); a Download button per font
(an extra yes for the owner, and the spec asks for none); keeping fonts in Cache Storage
`books-v1` (that cache belongs to downloaded books and is cleared with them).

## R2. Font files and licences

**Decision**: self-host from the upstream projects, as Literata and Atkinson were (JOURNAL, spec
001):

| Font | Upstream | Licence | Files |
| --- | --- | --- | --- |
| Source Serif 4 | [adobe-fonts/source-serif](https://github.com/adobe-fonts/source-serif) | OFL 1.1 | variable roman and italic (wght, opsz) |
| EB Garamond | [google/fonts `ofl/ebgaramond`](https://github.com/google/fonts/tree/main/ofl/ebgaramond) | OFL 1.1 | variable roman and italic (wght 400–800) |
| Gentium Book Plus | [google/fonts `ofl/gentiumbookplus`](https://github.com/google/fonts/tree/main/ofl/gentiumbookplus) | OFL 1.1 | static regular, italic, bold, bold italic |
| OpenDyslexic | [antijingoist/opendyslexic](https://github.com/antijingoist/opendyslexic) | OFL 1.1 | static regular, italic, bold, bold italic |

Files that come as TTF or OTF are compressed to woff2 once, with fontTools in a throwaway virtual
environment in the scratchpad. The exact commands are recorded in `static/reading-fonts/README.md`.
Nothing is added to the project's dependencies (FR-025). Each `OFL-*.txt` sits beside its files
(FR-019). Licences are checked against each repo's own OFL file at download time, not taken from
this table.

**Rationale**: same practice and licence as the fonts already shipped. Full character sets are
kept, since Gentium's wide coverage is why it's on the list.

**Alternatives considered**: Fontsource packages (a dependency, or files of uncertain version
taken from a CDN); Google Fonts hosting (a third party on every page turn, and no offline).

## R3. Font previews without downloading the fonts

**Decision**: each tile's "Aa" uses a subset of its font holding only `A` and `a`, about 1–3 KB as
woff2, under `static/fonts/preview/`. These are precached with the shell (about 15 KB for all six).
They're made in the same one-off fontTools step as R2 (`pyftsubset --text=Aa --flavor=woff2`).

**Rationale**: FR-020 forbids downloading a font before it is chosen, and FR-021 forbids loading
all six at full size to draw the tiles. A two-glyph subset is a separate, tiny file that satisfies
both.

**Alternatives considered**: inline SVG outlines of "Aa" (harder to keep crisp at every size, and
needs its own extraction step); plain text in a fallback face (the tile stops previewing the font).

## R4. Text sizes, and keeping saved sizes

**Decision**: sizes in pixels: 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 32 (13 steps,
default 20). The saved `size` becomes the pixel value. A saved value from 0 to 6 is an index from
the old table (15, 16, 18, 20, 22, 24, 28) and is mapped across on read.

**Rationale**: FR-008 asks for at least 12 steps from 14 to 32 and today's default kept (index 3,
20px). Old indices (0–6) and new pixel values (14–32) can't be confused, so one key holds both
safely (FR-022).

**Alternatives considered**: a new storage key (loses saved settings or needs a migration step
anyway); keeping an index into a longer table (a saved index would silently change size).

## R5. Weight

**Decision**: Regular 400, Medium 500, Bold 650 on body text, set by `font-weight`. The variable
fonts (Literata, Atkinson, Source Serif 4, EB Garamond) show every step. Gentium Book Plus and
OpenDyslexic have only 400 and 700, so the browser draws Medium as 400 and Bold as 700.

**Rationale**: Kindle, Kobo and Apple each offer a boldness control (research). 650 rather than 700
keeps Bold below headline weight on the variable fonts. Bold doesn't change colour, so contrast
stays in the calm band (spec 002 FR-009).

**Alternatives considered**: `-webkit-text-stroke` (smears at small sizes); faux bold
(`font-synthesis`), which looks smeared too.

## R6. Letter and word spacing

**Decision**: Normal: browser default. Wider: `letter-spacing: 0.04em; word-spacing: 0.12em`.
Widest: `letter-spacing: 0.08em; word-spacing: 0.24em`. ASSUMPTION: these values are a starting
point, to be checked by eye against the mock before the tasks are closed.

**Rationale**: the spacing evidence (research artifact; Dyslexie study, Arial spacing matched)
points to spacing, not letter shape, as the helpful variable. The
[British Dyslexia Association style guide](https://www.bdadyslexia.org.uk/advice/employers/creating-a-dyslexia-friendly-workplace/dyslexia-friendly-style-guide)
asks for wider spacing between letters, and word spacing wider again. Word spacing at three times
letter spacing follows that proportion. FR-015 asks each step to widen both.

**Alternatives considered**: two separate controls, as in Apple Books (more to choose, and the
spec settled on one).

## R7. Justify and hyphenation

**Decision**: Justify on sets `text-align: justify; hyphens: auto` on body text. Headings,
epigraphs and poems keep their own alignment. When a section's `<html>` has no `lang`, the reader
sets it from the book's metadata language on load, since the browser hyphenates only text with a
language. Without a language, or one the browser can't hyphenate, lines justify without hyphens
(spec edge case).

**Rationale**: browser hyphenation needs no dictionary (spec assumption). foliate's `load` event
already hands the reader each section's document (`Reader.svelte`).

**Alternatives considered**: a bundled hyphenation library such as Hyphenopoly (a dependency, and
FR-025).

## R8. Book's own fonts

**Decision**: the chosen font is always set on `html`, without `!important`. With the switch off,
body text and headings are also forced to it with `!important`, as today. With the switch on,
those forced rules are left out, so any font the edition sets on its own elements wins. Where the
edition sets none, text inherits the chosen font from `html` (spec edge case). Every other setting
still applies.

**Rationale**: the stylesheet forces the font today with `!important` (`reader-styles.ts`), which
is why typeset editions lose their design.

**Alternatives considered**: dropping all reader styles (would also drop size, theme colours and
margins, against the spec).

## R9. The phone sheet

**Decision**: `TextPanel` picks the sheet side from `MediaQuery('(max-width: 40rem)')` (Svelte's
reactive media query): `bottom` on phones, `right` otherwise. The shadcn sheet content gains one
prop to make its overlay transparent, so the page stays undimmed (FR-003). Bits UI already gives
the focus trap, Escape, outside-tap close and focus return (FR-007). The phone sheet's height is
capped at 62svh, rising to 88svh while More is open, with the body scrolling inside.

**Rationale**: reuses the sheet already in use (Subtraction: reuse what's here). Switching side on
resize keeps the open sheet (the component re-renders its content, and state lives in `settings`).

**Alternatives considered**: a second, custom bottom-sheet component (more code, and a second
focus trap to keep right); a drag-to-resize sheet (motion and gesture code the spec doesn't ask
for).

## R10. The controls

**Decision**:

- `Segmented.svelte` keeps its pill look but lays options out as one equal-width row that never
  wraps (FR-005). Its design-system page (`routes/design/segmented`) is updated to match.
- A new `ChoiceTiles.svelte` serves Font and Theme: a native radio group (visually hidden inputs,
  like `Segmented`), three across.
- Size is two buttons and an `<output>` inside `TextPanel`, with a polite live region announcing
  the new size (FR-023).
- Justify and Book's own fonts are `<button role="switch" aria-checked>`.
- More settings is a native `<details>`/`<summary>`.

**Rationale**: native radio groups and `<details>` give keyboard and screen-reader behaviour for
free. No new component library is needed (FR-025).

**Alternatives considered**: Bits UI's `RadioGroup` and `Switch` (more markup, for behaviour the
native elements already give).

## R11. Telling the owner when a font isn't available offline

**Decision**: when the sheet opens offline (`navigator.onLine === false`) and the chosen font's
file isn't in `fonts-v1`, the sheet shows one line under Font: "Garamond comes back when you're
online." The book frame's font stack ends in Literata, so the page is readable meanwhile.

**Rationale**: spec edge case. The check is one `caches.match` per open sheet.

## R12. Keeping a book's styles in their place (2026-12-11)

Asked after Pachinko's `div.galley-rw` beat the font, colour, line height, weight and spacing set on
`body`. How do other readers keep a book's own CSS from defeating the reader's settings?

**What others do**

- **Three tiers, by where the sheet sits.** Readium CSS ranks "USER > AUTHOR > RS": the reading
  system's defaults lose to the book, and the user's choices beat both
  ([CSS19 API](https://github.com/readium/readium-css/blob/develop/docs/CSS19-api.md)). Foliate does
  this by position: a "before" sheet prepended to `<head>` (line height, alignment, hyphens: defaults
  the book may override) and an "after" sheet appended (theme colours, font override,
  [reader.js](https://github.com/johnfactotum/foliate/blob/gtk4/src/reader/reader.js)). Our engine,
  Readest's foliate-js, already makes both elements (`paginator.js` `afterLoad`: `head.prepend` and
  `head.append`) and fills the first when `setStyles` gets `[before, after]`. Longshelf passes one
  string, so everything, house style included, lands after the book.
- **Forcing a setting: inherit or revert, with !important.** KOReader's tweaks are
  `* { line-height: inherit !important; }` and `* { font-family: inherit !important; }`, then
  `pre, code, kbd, samp, tt … { font-family: monospace !important; }`
  ([css_tweaks.lua](https://github.com/koreader/koreader/blob/master/frontend/ui/data/css_tweaks.lua)).
  Readium and Foliate use `* { font-family: revert !important; }`: `revert` falls back to the
  browser's own sheet, so code keeps monospace and `b`, `strong`, headings keep bold with no
  exclusion list. Readium chose `revert` over `inherit` because `inherit` on every element broke
  zoom in Firefox (comment in `ReadiumCSS-fontFamily_pref.css`).
- **Line height and spacing on named blocks.** Readium sets `line-height` on `body, p, li, div` and
  `letter-spacing` on `h1`–`h6, p, li, div, dt, dd`, with the value itself, `!important`. Spans and
  inline elements keep theirs.
- **Overrides only when chosen.** Readium gates each user setting on a flag set inline on `html`;
  nothing is forced until the reader picks a value. Calibre's colour override is never, dark only,
  or always.
- **Colours, all of them.** Calibre: `body * { color, background-color, border-color !important }`,
  then `img, svg, video, canvas` transparent, and links at a higher specificity so they win
  ([settings.pyj](https://github.com/kovidgoyal/calibre/blob/master/src/pyj/read_book/settings.pyj)).
  Readest forces colour and background on a list of block and inline elements, and rewrites black in
  the book's CSS to the theme colour.
- **Rewriting the book's CSS** (Readest's `transformStylesheet`) is the heavy end: it catches
  everything, at the cost of a CSS rewriter to maintain.
- **Cascade layers:** no reader found using `@layer` or `revert-layer` for this. Layers would not
  help on their own: a book's unlayered CSS beats any layered rule.

**Where Longshelf stands (after the 2026-12-11 fixes)**

Close to KOReader: one after sheet, `inherit !important` on every element for font, colour and
spacing, line height on named blocks, weight at Medium or Bold with a list of elements left bold.
Two gaps: house style (first-line indents, `p { margin: 0 !important }`, centred headings, quote and
poem styling) is forced on every book, even when the owner chose Book's font; and only text colour
is themed, so a book's own backgrounds and borders (Pachinko's grey scene breaks) show through in
Night.

**Recommended, not yet decided**

1. Pass `[before, after]` to `setStyles`. Before: house style the book may override (indents,
   paragraph spacing, heading and quote looks, alignment default). After: only what the owner set
   (size, font, line spacing, weight, spacing, Justify, theme colours).
2. In the after sheet, `revert !important` in place of `inherit` for font family and weight, which
   drops the hand-made exclusion lists: the browser keeps code monospace and `b`, `strong` and
   headings bold.
3. Theme backgrounds and borders as well as text colour (Calibre's rule), with images left
   transparent and links above it.
4. Skip rewriting book CSS and `@layer`.

Open: moving house style before the book means some editions will show their own indents and
headings. That's a design change the owner decides.

**Decided (owner, 2026-12-11, after a council)**

A scan of the owner's 654 books settled it: 99% set paragraph margins, 79% their own indents, 87% bold
by class rather than `b` or `strong`, 26% their own backgrounds, 14% a heading font.

- No split: house style in a before sheet would lose in nearly every book, and the look would vary.
  One after sheet, as now.
- Weight at Medium or Bold reaches text blocks only, like line height, so bold set by class on
  inline text stays bolder. Forcing weight on every element (shipped earlier the same day) flattened
  it.
- `inherit` stays for font and spacing; switch font family to `revert` only if Firefox shows
  Readium's zoom bug (untested).
- In dark themes, backgrounds inside the page are cleared; no borders, which would glare.
- No rewriting of book CSS, no `@layer`.

