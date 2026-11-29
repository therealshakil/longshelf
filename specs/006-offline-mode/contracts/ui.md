# UI contract: Offline mode (spec 006)

The interfaces between components. Look and copy come from [design-mocks/offline-mode.html](../../../design-mocks/offline-mode.html).

## `lib/offline/connection.svelte.ts`

```ts
/** Whether the app is offline: no connection, or the library came from the saved copy. */
export function connection(): { readonly offline: boolean };
/** Called by the root layout whenever its derived sync state changes. */
export function setOffline(offline: boolean): void;
```

## `lib/components/Cover.svelte`

```ts
props: {
  book: { title: string; authors: { name: string }[]; cover?: { url: string; alt?: string } | null };
  /** Fades the cover (offline, not on this device). Text is the caller's job. */
  away?: boolean;
  /** For the book page's large cover; tiles and rows leave the image decorative. */
  alt?: string;
}
```

- Fills its container's width at 2:3; the caller sets the width.
- Shows the image; on no cover or a load error, the typeset binding (title, rule, author).
- Below about 5.5rem wide, the binding shows `initial` only.
- Never uses the accent colour.

## `lib/components/DownloadButton.svelte` (rewritten)

```ts
props: {
  book: { id: string; title: string; cover?: { url: string } | null };
  file: { url: string; format: string; size?: number } | null;
  downloaded?: boolean;        // bindable, as in spec 004
  preview?: { ... };           // unchanged: design catalogue only
}
```

- One 2.75rem round button; states and names per [data-model.md](../data-model.md).
- On a finished download, also stores `book.cover.url` in `covers-v1` (R5).
- The tick's menu: "On this device · {size}", then Update · {size} when one is ready, Remove from this device, All downloads (`/library?tab=downloaded`).
- Messages render below the book page's action row, not inside the button.

## `lib/components/LibraryTabs.svelte`

- `TABS` gains `{ id: 'downloaded', label: 'Downloaded', icon: true }`, last.
- The icon tab renders the download icon with `aria-label` and `title` set to its label.

## `routes/library` Downloaded panel

- Browser-only list per [data-model.md](../data-model.md); a `BookTile` per item with `size` shown and no ✓.
- Note line: "{n} books · {size} on this device. Most recently read first." and a "Manage storage" link to `/settings/storage`.
- Empty: "Nothing on this device yet." and "Tap the arrow on a book's page and it'll be here, ready to read with no connection."

## `BookTile`, `SearchResults`, `LedgerRow`, `CurrentBook`

- Use `Cover`.
- When `connection().offline` and not on this device: `away` on the cover, muted title, and a "Needs a connection" line (cloud-off icon, hidden from screen readers; the words are read).
- `SearchResults`, offline, downloaded: an "On this device" line (check icon).
- Online: unchanged from today (BookTile keeps the ✓ on downloaded covers).

## `OfflineNote` (Library)

- Offline text: "Offline. {n} books are on this device and open now." with "See downloaded books" linking to `/library?tab=downloaded`. With none: "Offline. Nothing is downloaded on this device yet, so books need a connection to open." (today's wording).
