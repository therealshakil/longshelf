# Spec ideas

Rough ideas parked for a future spec. Nothing here is decided.

## Search autocomplete (2026-11-28)

The owner asked for "search autocomplete":
suggestions appearing as you type in the header search box, "Search your library".

What it might involve:

- Reuse MiniSearch's built-in `autoSuggest`, per DR-0008. No new dependency.
- The search box becomes a combobox, with full keyboard use (arrows, Enter, Escape) and screen-reader announcements.
- Works offline, from the same index the search page already builds in the browser.
- Follows spec 006: books not on the device are marked "Needs a connection", as in search results.
- Calm to watch: no flashing, and the list doesn't jump or reorder while you type.

Owner's answers (2026-11-28):

- Suggest books, authors and tags.
- Show small covers beside book suggestions (the spec 006 cover stand-in where there's none).
