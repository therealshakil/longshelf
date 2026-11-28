# Quickstart: checking offline mode (spec 006)

Run from the repo root. Uses the sample library (Standard Ebooks).

## Automated

```bash
pnpm test          # unit: initial letter, Downloaded order, away logic
pnpm test:e2e      # includes the offline-mode spec below
pnpm test:a11y     # on demand: new states in light, dark and Night, phone and desktop
pnpm design:compare --only book,library,search   # on demand: beside the approved mock
```

The e2e spec covers, in one browser context:

1. Book page: tap the download mark, see the ring, then the tick; the tick's menu lists the size and Remove from this device; remove, and the arrow returns.
2. Download two books. Library → Downloaded tab (last, icon only): both listed, the read one first, sizes add up to the note line.
3. Go offline (`context.setOffline(true)`). All Books: downloaded books normal, the others faded with "Needs a connection", same order as online. The offline line links to the Downloaded tab.
4. Search offline: downloaded rows say "On this device"; others "Needs a connection"; a faded result still opens its book page.
5. A book with no cover shows its title and author on the binding; in search rows, its first letter.
6. Come back online: fading and labels go without a reload.

## By hand, on the owner's phone

1. Open a book page: the download mark is quieter than Continue reading. Download; watch the ring.
2. Library: the download mark sits at the end of the tabs and stays in view while scrolling the tabs.
3. Airplane mode, reopen the app from the home screen: shelves show what opens; the Downloaded tab lists it all.
4. SC-006: say whether the book page feels quieter and the tab is easy to find. Record it in `docs/JOURNAL.md`.
