# Data model: Reader text settings

All of it lives on the device. Nothing is sent to the mirror.

## Reader settings

One object per device, in `localStorage` under the existing key `longshelf.reader.v1`
(`apps/web/src/lib/reader/settings.ts`). Read with `parseSettings`, which never throws. Each field
falls back to its default when missing or unknown (FR-022).

| Field | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 32 (px) | 20 | A saved 0–6 is an old index into 15, 16, 18, 20, 22, 24, 28 and is mapped across (research R4) |
| `font` | `literata`, `source`, `garamond`, `gentium`, `atkinson`, `dyslexic` | `literata` | `atkinson` keeps its existing value |
| `theme` | `system`, `paper`, `night` | `system` | unchanged |
| `page` | `pages`, `scroll` | `pages` | default changed earlier on this branch |
| `spacing` | `tight`, `normal`, `loose` | `normal` | unchanged |
| `margins` | `narrow`, `medium`, `wide` | `medium` | unchanged |
| `weight` | `regular`, `medium`, `bold` | `regular` | new |
| `letters` | `normal`, `wider`, `widest` | `normal` | new; widens word spacing too |
| `justify` | `true`, `false` | `false` | new; hyphens only while `true` (FR-002) |
| `ownFonts` | `true`, `false` | `false` | new |

"Back to the defaults" writes `DEFAULTS` (FR-018).

## Reading font

A fixed table in code, not stored.

| Field | Meaning |
| --- | --- |
| `id` | the `font` value above |
| `name` | label on the tile ("Garamond") and in the offline line |
| `family` | CSS family name inside the book frame |
| `files` | the woff2 files with weight range and style, under `/fonts/` (Literata, Atkinson) or `/reading-fonts/` (the rest) |
| `preview` | the two-glyph preview file under `/fonts/preview/` |
| `licence` | the `OFL-*.txt` beside the files |

## Caches

| Cache | Holds | Filled |
| --- | --- | --- |
| `shell-<version>` | app shell, Literata, Atkinson, the six previews | on install, as today |
| `fonts-v1` (new) | `/reading-fonts/*` files | the first time the book frame fetches each one |

`fonts-v1` isn't versioned with the app, so fonts survive app updates. A changed font file gets a
new file name.
