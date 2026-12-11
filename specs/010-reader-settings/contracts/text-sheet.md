# Contract: the Text sheet and the book stylesheet

This feature has no API. Its two contracts are the sheet's accessible structure, which tests
query by role and name, and what the book stylesheet does for each setting.

## Sheet structure (FR-001, FR-023)

The sheet is a dialog named "Text". In order:

| Control | Role and name | Values |
| --- | --- | --- |
| Smaller text | button "Smaller text" | disabled at 14px |
| Size | status (polite), text "N px" | |
| Larger text | button "Larger text" | disabled at 32px |
| Font | radiogroup "Font" | radios "Literata", "Source Serif", "Garamond", "Gentium", "Atkinson", "OpenDyslexic", then "Book's font" (a full-width tile below the six, hint "As the edition was designed", no "Aa") |
| Theme | radiogroup "Theme" | radios "Match system", "Paper", "Night" (visible labels System, Paper, Night) |
| Page | radiogroup "Page" | radios "Turn pages", "Scroll" |
| More settings | disclosure (`summary`) "More settings", closed on open | |
| Line spacing | radiogroup "Line spacing" | "Tight", "Normal", "Loose" |
| Margins | radiogroup "Margins" | "Narrow", "Medium", "Wide" |
| Weight | radiogroup "Weight" | "Regular", "Medium", "Bold" |
| Letter spacing | radiogroup "Letter spacing" | "Normal", "Wider", "Widest" |
| Justify | switch "Justify" | off by default |
| Back to the defaults | button "Back to the defaults" | |
| Close | button "Close" | |

Below 40rem the dialog is anchored to the bottom edge; from 40rem it is anchored to the right. No
backdrop dims the page in either case.

Offline, with the chosen font not yet kept: one line of text under Font, "<Name> comes back when
you're online."

## Book stylesheet (`bookCss`)

| Setting | Effect inside the book |
| --- | --- |
| `size` | body `font-size` in rem (px / 16) |
| `font` | `html` font-family is the chosen family, then Literata, then generic; body and headings forced to it unless `ownFonts`; with `ownFonts` the family is Literata and no other font is loaded |
| `weight` | body `font-weight` 400, 500 or 650 |
| `letters` | body `letter-spacing` 0, 0.04em or 0.08em; `word-spacing` 0, 0.12em or 0.24em |
| `justify` false | `text-align: start; hyphens: manual` (today's behaviour) |
| `justify` true | body paragraphs `text-align: justify; hyphens: auto`; headings, epigraphs and poems unchanged |
| `ownFonts` true (Book's font chosen) | no forced `font-family` on body or headings |
| unchanged | spacing, margins, theme colours, page mode, chapter-opening rules |

Only the chosen font's `@font-face` rules are written into the book, so no other font file is
requested (FR-020).
