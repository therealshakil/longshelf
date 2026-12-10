# Reading fonts

Fonts offered in the reader's Text sheet beyond Literata and Atkinson (spec 010).
They live here, outside `static/fonts/`, so the service worker doesn't precache them:
each downloads only when a reader picks it, then stays in the `fonts-v1` cache for offline reading (research R1).

All four are under the SIL Open Font License 1.1; each licence sits beside its files.

## Sources (downloaded 2026-12-10)

| Font | Upstream | Version | Files here |
| --- | --- | --- | --- |
| Source Serif 4 | [adobe-fonts/source-serif](https://github.com/adobe-fonts/source-serif) | release 4.005R, `source-serif-4.005_WOFF2.zip`, `VAR/` | `SourceSerif4-var.woff2`, `SourceSerif4-Italic-var.woff2` (as shipped) |
| EB Garamond | [google/fonts `ofl/ebgaramond`](https://github.com/google/fonts/tree/main/ofl/ebgaramond) | commit `f8c1d3d` | `EBGaramond-var.woff2`, `EBGaramond-Italic-var.woff2` (from the `[wght]` TTFs) |
| Gentium Book Plus | [google/fonts `ofl/gentiumbookplus`](https://github.com/google/fonts/tree/main/ofl/gentiumbookplus) | commit `ad02c8e` | Regular, Italic, Bold, BoldItalic (from the TTFs) |
| OpenDyslexic | [antijingoist/opendyslexic](https://github.com/antijingoist/opendyslexic) | commit `1824da5`, `compiled/` | Regular, Italic, Bold, BoldItalic (as shipped; `Bold-Italic` renamed `BoldItalic`) |

## How they were made

fontTools and brotli in a throwaway virtual environment, never a project dependency (FR-025).

TTF to woff2, full character set kept:

```python
from fontTools.ttLib import TTFont
f = TTFont('EBGaramond[wght].ttf'); f.flavor = 'woff2'; f.save('EBGaramond-var.woff2')
```

The tile previews in `static/fonts/preview/` hold only `A` and `a` (1.5–3.6 KB each), made from the full fonts:

```sh
pyftsubset <font>.woff2 --text=Aa --flavor=woff2 --layout-features= --no-hinting --output-file=<id>.woff2
```

## Changing a font

A changed file gets a new file name, so the unversioned `fonts-v1` cache never serves a stale copy.
